package ie.bookanything.payments

import com.stripe.param.billing.MeterEventCreateParams
import ie.bookanything.booking.BookingRepository
import ie.bookanything.booking.BookingStatus
import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.Plan
import ie.bookanything.db.Db
import ie.bookanything.db.instant
import ie.bookanything.db.instantOrNull
import ie.bookanything.db.queryOne
import ie.bookanything.db.update
import ie.bookanything.db.uuid
import ie.bookanything.jobs.Job
import ie.bookanything.jobs.JobQueue
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory
import java.sql.Connection
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.util.UUID

/**
 * Bookings past a paid plan's monthly limit (docs/specs/pricing.md P7 to P11). A paid plan never refuses a booking for
 * its limit. Each booking past it is recorded in `extra_bookings` with the booking, and reported to a Stripe billing
 * meter, one unit for each booking, the same way as the AI overage is ([ExtraBookingJob]). The meter's price bills
 * EUR 2 for each 100 units, rounded up to the next 100 (Stripe's `transform_quantity`), with the next invoice.
 */
object ExtraBookings {
    /** Extra bookings are sold in blocks of this many (P9). */
    const val BLOCK = 100

    /** The price of each block, in euro cents (P9). */
    const val BLOCK_CENTS = 200

    /** The event name of the Stripe billing meter that counts extra bookings. */
    const val METER_EVENT = "extra_bookings"

    const val JOB_KIND = "extra_booking_report"

    /** How many of [used] bookings this month are past [limit]. */
    fun count(used: Long, limit: Int): Long = (used - limit).coerceAtLeast(0)

    /** What [extra] bookings cost, rounded up to the next block (P9): 1,001 bookings on Growing cost EUR 2 extra. */
    fun cents(extra: Long): Long = (extra + BLOCK - 1) / BLOCK * BLOCK_CENTS

    /**
     * The next plan up, when [plan]'s price and its extra bookings at [used] bookings come to at least that plan's price
     * (P11: Growing with 5,000 bookings pays EUR 99 in all, which is what Busy costs). Null on Free, at the top, and while
     * staying is cheaper.
     */
    fun betterPlan(plan: Plan, used: Long): Plan? {
        val next = plan.next ?: return null
        if (!plan.isPaid) return null
        val total = plan.monthlyPriceCents + cents(count(used, plan.monthlyBookingLimit))
        return next.takeIf { total >= it.monthlyPriceCents }
    }

    /** How long after a hold lapses its report waits, so that the expiry job (every minute) has run. */
    val SETTLE: Duration = Duration.ofMinutes(2)

    /**
     * Records booking [bookingId] as extra on [plan], in the booking's transaction, and queues its report to the meter.
     * A booking held for online payment is reported only once its hold is settled ([holdExpiresAt]): a hold that lapses
     * unpaid is not a booking taken, so it is not billed (P5).
     */
    fun record(conn: Connection, businessId: UUID, bookingId: UUID, plan: Plan, now: Instant, holdExpiresAt: Instant?) {
        ExtraBookingRepository.insert(conn, businessId, bookingId, plan, now)
        enqueue(conn, businessId, bookingId, holdExpiresAt?.plus(SETTLE))
    }

    fun enqueue(conn: Connection, businessId: UUID, bookingId: UUID, runAt: Instant?) {
        JobQueue.enqueue(
            conn, JOB_KIND,
            JsonObject(mapOf("bookingId" to JsonPrimitive(bookingId.toString()), "businessId" to JsonPrimitive(businessId.toString()))),
            runAt = runAt,
        )
    }
}

/** Where usage is reported: a Stripe billing meter. */
fun interface MeterReporter {
    /** Reports [units] for the Stripe customer; [identifier] makes retries idempotent. */
    fun report(customerId: String, units: Long, identifier: String, at: Instant)
}

class StripeMeterReporter(private val gateway: StripeGateway, private val eventName: String) : MeterReporter {
    override fun report(customerId: String, units: Long, identifier: String, at: Instant) {
        gateway.createMeterEvent(
            MeterEventCreateParams.builder()
                .setEventName(eventName)
                .putPayload("stripe_customer_id", customerId)
                .putPayload("value", units.toString())
                .setIdentifier(identifier)
                .setTimestamp(at.epochSecond)
                .build(),
        )
    }
}

data class ExtraBookingRow(val bookingId: UUID, val businessId: UUID, val createdAt: Instant, val reportedAt: Instant?)

object ExtraBookingRepository {
    fun insert(conn: Connection, businessId: UUID, bookingId: UUID, plan: Plan, at: Instant) {
        conn.update(
            "INSERT INTO extra_bookings (booking_id, business_id, plan, created_at) VALUES (?, ?, ?::business_plan, ?)",
            bookingId, businessId, plan.wire, at,
        )
    }

    fun get(conn: Connection, bookingId: UUID): ExtraBookingRow? = conn.queryOne(
        "SELECT booking_id, business_id, created_at, reported_at FROM extra_bookings WHERE booking_id = ?", bookingId,
    ) { ExtraBookingRow(it.uuid("booking_id"), it.uuid("business_id"), it.instant("created_at"), it.instantOrNull("reported_at")) }

    fun markReported(conn: Connection, bookingId: UUID, at: Instant) {
        conn.update("UPDATE extra_bookings SET reported_at = ? WHERE booking_id = ?", at, bookingId)
    }

    fun delete(conn: Connection, bookingId: UUID) {
        conn.update("DELETE FROM extra_bookings WHERE booking_id = ?", bookingId)
    }
}

/**
 * The `extra_booking_report` job: reports one extra booking to the meter, once. A booking that is still held waits for
 * its hold to settle, and one whose hold lapsed unpaid is dropped instead: it no longer counts towards the month, so
 * the next booking takes its place as the extra one. Off (with a warning) when the server has no extra-bookings price
 * (`STRIPE_PRICE_EXTRA_BOOKINGS`) or the business has no Stripe customer; the row then stays unreported.
 */
class ExtraBookingJob(private val db: Db, private val clock: Clock, private val reporter: MeterReporter?) {
    private val log = LoggerFactory.getLogger(ExtraBookingJob::class.java)

    fun handle(job: Job) {
        val bookingId = UUID.fromString(job.payload["bookingId"]!!.jsonPrimitive.content)
        val businessId = UUID.fromString(job.payload["businessId"]!!.jsonPrimitive.content)
        db.txBlocking(businessId) { conn ->
            val row = ExtraBookingRepository.get(conn, bookingId) ?: return@txBlocking
            if (row.reportedAt != null) return@txBlocking
            val booking = BookingRepository.get(conn, businessId, bookingId) ?: return@txBlocking
            when (booking.status) {
                BookingStatus.EXPIRED -> return@txBlocking ExtraBookingRepository.delete(conn, bookingId)
                BookingStatus.HELD -> {
                    val settled = maxOf(booking.holdExpiresAt ?: clock.instant(), clock.instant()).plus(ExtraBookings.SETTLE)
                    return@txBlocking ExtraBookings.enqueue(conn, businessId, bookingId, settled)
                }
                else -> Unit
            }
            val customer = BusinessRepository.findById(conn, businessId)?.stripeCustomerId
            if (reporter == null || customer == null) {
                log.warn("extra booking {} not reported (no extra-bookings price, or the business has no Stripe customer)", bookingId)
                return@txBlocking
            }
            reporter.report(customer, 1, "extra-booking-$bookingId", row.createdAt)
            ExtraBookingRepository.markReported(conn, bookingId, clock.instant())
        }
    }
}
