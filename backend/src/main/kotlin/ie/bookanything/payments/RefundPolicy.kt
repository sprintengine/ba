package ie.bookanything.payments

import java.time.Duration
import java.time.Instant

/** Staff override for a business cancellation: "policy" | "full" | "none". */
enum class RefundOverride {
    POLICY, FULL, NONE;

    val key: String get() = name.lowercase()

    companion object {
        /** `policy`, `full` or `none`; null for anything else. */
        fun parse(raw: String): RefundOverride? = entries.firstOrNull { it.key == raw }
    }
}

data class RefundDecision(val amountCents: Int, val reason: String)

/**
 * Pure refund policy (docs/architecture.md section 7):
 * - business (or system) cancels → full refund of amount paid;
 * - customer cancels ≥ cancellation_notice_hours before start → full refund;
 * - later → late_cancellation_refund_percent of amount paid (rounded down);
 * - staff may override with "full" or "none".
 */
object RefundPolicy {
    fun decide(
        actor: CancelActor,
        now: Instant,
        start: Instant,
        cancellationNoticeHours: Int,
        lateCancellationRefundPercent: Int,
        amountPaidCents: Int,
        amountRefundedCents: Int,
        override: RefundOverride = RefundOverride.POLICY,
    ): RefundDecision {
        val refundable = (amountPaidCents - amountRefundedCents).coerceAtLeast(0)
        if (refundable == 0) return RefundDecision(0, "Nothing has been paid.")
        return when (override) {
            RefundOverride.FULL -> RefundDecision(refundable, "The business gave a full refund.")
            RefundOverride.NONE -> RefundDecision(0, "The business chose not to give a refund.")
            RefundOverride.POLICY -> when (actor) {
                CancelActor.BUSINESS, CancelActor.SYSTEM -> RefundDecision(refundable, "The business cancelled, so it's a full refund.")
                CancelActor.CUSTOMER -> {
                    val notice = Duration.ofHours(cancellationNoticeHours.toLong())
                    if (!now.plus(notice).isAfter(start)) {
                        RefundDecision(
                            refundable, "Cancelled ${enough(cancellationNoticeHours)} the start, so it's a full refund.",
                        )
                    } else {
                        val pct = lateCancellationRefundPercent.coerceIn(0, 100)
                        val amount = minOf(refundable, (amountPaidCents.toLong() * pct / 100).toInt())
                        RefundDecision(
                            amount,
                            if (pct == 0) {
                                "Cancelled ${tooLate(cancellationNoticeHours)} the start, so there's no refund."
                            } else {
                                "Cancelled ${tooLate(cancellationNoticeHours)} the start, so it's a $pct% refund."
                            },
                        )
                    }
                }
            }
        }
    }

    private fun hours(count: Int) = if (count == 1) "1 hour" else "$count hours"

    private fun enough(noticeHours: Int) = if (noticeHours == 0) "before" else "at least ${hours(noticeHours)} before"

    /** With no notice needed, only a cancellation after the start is late. */
    private fun tooLate(noticeHours: Int) = if (noticeHours == 0) "after" else "less than ${hours(noticeHours)} before"
}
