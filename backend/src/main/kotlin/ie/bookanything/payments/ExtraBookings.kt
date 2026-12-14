package ie.bookanything.payments

import com.stripe.net.RequestOptions
import com.stripe.param.InvoiceItemCreateParams
import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.Plan
import ie.bookanything.business.Policies
import ie.bookanything.business.limitPlan
import ie.bookanything.db.Db
import ie.bookanything.db.count
import ie.bookanything.db.query
import ie.bookanything.db.queryOne
import ie.bookanything.db.update
import ie.bookanything.db.uuid
import org.slf4j.LoggerFactory
import java.sql.Connection
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID

/**
 * Bookings past a paid plan's monthly limit (docs/specs/pricing.md P7 to P11). A paid plan never refuses a booking for
 * its limit. Once the month has ended, the bookings past it are billed at EUR 2 for each 100 started, as one invoice
 * item on the next subscription invoice ([ExtraBookingBilling]).
 */
object ExtraBookings {
    /** Extra bookings are sold in blocks of this many (P9). */
    const val BLOCK = 100

    /** The price of each block, in euro cents (P9). */
    const val BLOCK_CENTS = 200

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

    /**
     * How long after a month ends its extra bookings are billed: the longest hold that an owner may set, and an hour for
     * the expiry task, so that every hold made before the month ended has been paid or has lapsed.
     */
    val SETTLE: Duration = Duration.ofMinutes(Policies.HOLD_MINUTES.last.toLong()).plusHours(1)
}

/** Where a month's extra bookings are charged: a pending invoice item on the business's Stripe customer. */
fun interface ExtraBookingCharger {
    /** Charges [cents] for [extra] bookings in [month]. [idempotencyKey] makes a retry safe. Returns the item's id. */
    fun charge(customerId: String, month: YearMonth, extra: Long, cents: Long, idempotencyKey: String): String
}

class StripeExtraBookingCharger(private val gateway: StripeGateway) : ExtraBookingCharger {
    override fun charge(customerId: String, month: YearMonth, extra: Long, cents: Long, idempotencyKey: String): String =
        gateway.createInvoiceItem(
            InvoiceItemCreateParams.builder()
                .setCustomer(customerId)
                .setCurrency("eur")
                .setAmount(cents)
                // The beta coupon is 50% off the plan only (docs/specs/pricing.md P17), not off what is used.
                .setDiscountable(false)
                .setDescription(
                    "Extra bookings in ${month.format(MONTH)}: ${"%,d".format(Locale.ROOT, extra)}, at EUR 2 for each " +
                        "${ExtraBookings.BLOCK} or part of ${ExtraBookings.BLOCK}",
                )
                .putMetadata("kind", "extra_bookings")
                .putMetadata("month", month.toString())
                .build(),
            RequestOptions.builder().setIdempotencyKey(idempotencyKey).build(),
        )

    private companion object {
        val MONTH: DateTimeFormatter = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH)
    }
}

/**
 * Bills each paid business's extra bookings once its calendar month has ended in its time zone (P10). It counts the
 * month's bookings, which leaves out holds that lapsed, takes away the limit of the plan that applied that month
 * ([limitPlan]), and charges EUR 2 for each 100 started as one invoice item, which Stripe puts on the next subscription
 * invoice. Each month is billed once: `extra_booking_charges` records it, even when there was nothing to charge.
 */
class ExtraBookingBilling(private val db: Db, private val clock: Clock, private val charger: ExtraBookingCharger?) {
    private val log = LoggerFactory.getLogger(ExtraBookingBilling::class.java)

    /** A periodic task. Returns how many businesses were charged. */
    fun run(): Int {
        val charger = charger ?: return 0
        val now = clock.instant()
        val ids = db.txBlocking { conn ->
            conn.query("SELECT id FROM businesses WHERE stripe_subscription_id IS NOT NULL AND stripe_customer_id IS NOT NULL") {
                it.uuid("id")
            }
        }
        // One business's failure, such as a Stripe error, must not stop the others. Its month stays unbilled, so the next
        // run tries it again.
        return ids.count { id ->
            runCatching { bill(id, now, charger) }
                .onFailure { log.warn("extra bookings of business {} not billed", id, it) }
                .getOrDefault(false)
        }
    }

    private fun bill(businessId: UUID, now: Instant, charger: ExtraBookingCharger): Boolean = db.txBlocking(businessId) { conn ->
        val business = BusinessRepository.findById(conn, businessId) ?: return@txBlocking false
        val thisMonth = YearMonth.from(now.atZone(business.zone))
        val month = thisMonth.minusMonths(1)
        val end = thisMonth.atDay(1).atStartOfDay(business.zone).toInstant()
        if (now < end.plus(ExtraBookings.SETTLE) || ExtraBookingCharges.exists(conn, businessId, month)) return@txBlocking false
        val start = month.atDay(1).atStartOfDay(business.zone).toInstant()
        // A move down that landed after the month ended doesn't lower that month's limit.
        val from = business.planDowngradedFrom
        val at = business.planDowngradedAt
        val plan = if (from != null && at != null && at >= end) maxOf(from, business.plan) else business.limitPlan(end.minusSeconds(1))
        val used = ExtraBookingCharges.bookingsBetween(conn, businessId, start, end)
        val extra = if (plan.isPaid) ExtraBookings.count(used, plan.monthlyBookingLimit) else 0
        val cents = ExtraBookings.cents(extra)
        val customer = business.stripeCustomerId
        val itemId = if (extra > 0 && customer != null) {
            charger.charge(customer, month, extra, cents, "bookanything-extra-bookings-$businessId-$month")
        } else {
            null
        }
        ExtraBookingCharges.insert(conn, businessId, month, extra, cents, itemId, now)
        itemId != null
    }
}

object ExtraBookingCharges {
    /** Bookings created in [[from], [to]), leaving out holds that expired unpaid, as the monthly count does. */
    fun bookingsBetween(conn: Connection, businessId: UUID, from: Instant, to: Instant): Long = conn.count(
        "SELECT count(*) FROM bookings WHERE business_id = ? AND created_at >= ? AND created_at < ? AND status <> 'expired'",
        businessId, from, to,
    )

    fun exists(conn: Connection, businessId: UUID, month: YearMonth): Boolean = conn.queryOne(
        "SELECT 1 AS one FROM extra_booking_charges WHERE business_id = ? AND month = ?",
        businessId, month.atDay(1),
    ) { true } ?: false

    fun insert(conn: Connection, businessId: UUID, month: YearMonth, extra: Long, cents: Long, itemId: String?, at: Instant) {
        conn.update(
            "INSERT INTO extra_booking_charges (business_id, month, extra_bookings, cents, stripe_invoice_item_id, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?)",
            businessId, month.atDay(1), extra.toInt(), cents.toInt(), itemId, at,
        )
    }
}
