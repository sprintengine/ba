package ie.bookanything.booking

import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.BusinessRow
import ie.bookanything.business.Plan
import ie.bookanything.business.limitPlan
import ie.bookanything.db.Db
import ie.bookanything.db.afterCommit
import ie.bookanything.http.Errors
import ie.bookanything.http.startIn
import ie.bookanything.observability.AppMetrics
import ie.bookanything.observability.Telemetry
import ie.bookanything.payments.PaymentRepository
import java.security.SecureRandom
import java.sql.Connection
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

/** Shared helpers for the booking transaction (locking, holds, references, answers, limits). */
object BookingSupport {
    private val random = SecureRandom()
    private const val CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

    fun newReference(conn: Connection, businessId: UUID): String {
        repeat(10) {
            val code = "BA-" + (1..6).map { CROCKFORD[random.nextInt(CROCKFORD.length)] }.joinToString("")
            if (!BookingRepository.referenceExists(conn, businessId, code)) return code
        }
        error("Could not allocate a booking reference")
    }

    /**
     * Expires stale holds (held and past hold_expires_at): status → expired, allocations released,
     * pending charges cancelled. Scoped to [resourceIds] when given, else all (periodic job).
     */
    fun expireStaleHolds(conn: Connection, now: Instant, businessId: UUID? = null, resourceIds: Collection<UUID>? = null): List<
        Pair<
            UUID,
            UUID,
            >,
        > {
        if (resourceIds != null && resourceIds.isEmpty()) return emptyList()
        val expired = BookingRepository.expireHolds(conn, now, businessId, resourceIds)
        if (expired.isNotEmpty()) {
            val ids = expired.map { it.first }
            AllocationRepository.release(conn, ids)
            PaymentRepository.cancelPendingCharges(conn, ids)
            conn.afterCommit { Telemetry.metrics.holds(AppMetrics.HoldOutcome.EXPIRED, expired.size) }
        }
        return expired
    }

    fun monthlyBookingCount(conn: Connection, business: BusinessRow, now: Instant): Long {
        val monthStart = LocalDate.ofInstant(now, business.zone).withDayOfMonth(1).startIn(business.zone)
        return BookingRepository.countCreatedSince(conn, business.id, monthStart)
    }

    /**
     * Takes the business's monthly count for this transaction, so bookings made at once count one after another: each
     * counting first, they all saw the last place free (Free), or all missed that they were past the limit (paid plans).
     */
    fun lockBookingLimit(conn: Connection, business: BusinessRow) {
        BusinessRepository.lockMonthlyBookings(conn, business.id)
    }

    /** What the monthly limit means for one more booking (docs/specs/pricing.md P5 to P9). */
    enum class LimitOutcome {
        /** Below the limit, and it stays below. */
        WITHIN,

        /** This booking reaches the limit exactly: the owner is told (P6, P8). */
        REACHES,

        /** Past a paid plan's limit: taken, and billed with the month's other extra bookings once it ends (P7, P9, P10). */
        EXTRA,
    }

    data class LimitCheck(val plan: Plan, val outcome: LimitOutcome)

    /**
     * Checks one more booking against the monthly limit of the plan that applies this month ([limitPlan]). Refuses it
     * past the limit on Free (P6); never on a paid plan (P7). Call it holding [lockBookingLimit]'s lock.
     */
    fun checkBookingLimit(conn: Connection, business: BusinessRow, now: Instant): LimitCheck {
        val plan = business.limitPlan(now)
        val limit = plan.monthlyBookingLimit.toLong()
        val count = monthlyBookingCount(conn, business, now)
        val outcome = when {
            count < limit - 1 -> LimitOutcome.WITHIN
            count == limit - 1 -> LimitOutcome.REACHES
            plan.refusesPastLimit ->
                throw Errors.planLimit("${business.name} can't take more online bookings this month. Please contact them directly.")
            else -> LimitOutcome.EXTRA
        }
        return LimitCheck(plan, outcome)
    }

    fun requireBlockingStatus(b: BookingRow, allowed: Set<BookingStatus>, action: String) {
        if (b.status !in allowed) throw Errors.policy("This booking can't be $action because it is ${b.status.label}.")
    }
}

/**
 * [booking] as it stands now, read in a new transaction. A cancellation's refund reaches the provider after its
 * transaction commits ([RefundSettlement]), so a response that reports the refund reads the booking again.
 */
suspend fun Db.current(booking: BookingRow): BookingRow =
    read(booking.businessId) { BookingRepository.get(it, booking.businessId, booking.id) } ?: booking
