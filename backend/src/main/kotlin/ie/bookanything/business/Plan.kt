package ie.bookanything.business

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import java.time.Instant
import java.time.YearMonth

/**
 * A business's bookanything plan (`business_plan`), serialised as its [wire] value (docs/specs/pricing.md). The stored
 * values stay `free`, `pro` and `business`; only the names that people see changed (P4). Every plan has unlimited
 * services, staff, resources and people who can sign in: bookings are the only limit (P2).
 */
@Serializable
enum class Plan(
    /** The name that people see: "Growing" for `pro`. */
    val displayName: String,
    /** Bookings a month that the plan includes (P1). */
    val monthlyBookingLimit: Int,
    /** The price a month without VAT, in euro cents (P1). */
    val monthlyPriceCents: Int,
) {
    @SerialName("free")
    FREE("Free", 100, 0),

    @SerialName("pro")
    PRO("Growing", 1_000, 1_900),

    @SerialName("business")
    BUSINESS("Busy", 10_000, 9_900),
    ;

    /** The `business_plan` database value and the JSON value. */
    val wire: String get() = name.lowercase()

    /** A plan paid for: listed on the marketplace, no badge, AI overage, a Stripe subscription. */
    val isPaid: Boolean get() = this != FREE

    /**
     * Whether a booking past the limit is refused. Only Free refuses (P6). A paid plan takes it and bills it as an extra
     * booking (P7, P9).
     */
    val refusesPastLimit: Boolean get() = !isPaid

    /** The plan to upgrade to for more, or null at the top. */
    val next: Plan? get() = entries.getOrNull(ordinal + 1)

    companion object {
        fun parse(wire: String): Plan = entries.first { it.wire == wire }

        /** The plan named by [wire], or null when it names none (client input, Stripe metadata). */
        fun parseOrNull(wire: String?): Plan? = entries.firstOrNull { it.wire == wire }
    }
}

/**
 * The plan whose limit applies to this calendar month (in the business's time zone) at [now]. A move to a lower plan
 * lands when Stripe says so, but the lower limit only starts with the next calendar month (P13). Until then the business
 * keeps the limit of the plan that it moved down from, so that nothing is refused and no booking is billed as extra
 * because of the move.
 */
fun BusinessRow.limitPlan(now: Instant): Plan {
    val from = planDowngradedFrom ?: return plan
    val at = planDowngradedAt ?: return plan
    val sameMonth = YearMonth.from(at.atZone(zone)) == YearMonth.from(now.atZone(zone))
    return if (sameMonth && from > plan) from else plan
}
