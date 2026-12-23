package ie.bookanything.payments

import ie.bookanything.AppContext
import ie.bookanything.audit.Audit
import ie.bookanything.auth.Role
import ie.bookanything.booking.BookingSupport
import ie.bookanything.business.BusinessRow
import ie.bookanything.business.Plan
import ie.bookanything.business.limitPlan
import ie.bookanything.businessAccess
import ie.bookanything.http.Errors
import ie.bookanything.http.receiveBody
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import java.time.Instant
import java.util.Locale

@Serializable
data class BillingCheckoutInput(val plan: String, val returnUrl: String)

/** This month's bookings against the plan (docs/specs/pricing.md P5 to P11). */
@Serializable
data class BillingUsage(
    val bookingsThisMonth: Int,
    /**
     * Bookings a month that the plan includes. For the rest of a month in which the business moved to a lower plan, it is
     * the higher plan's (P13).
     */
    val limit: Int,
    /** Bookings this month past a paid plan's limit (0 on Free, which refuses them instead), and what they cost (P8, P9). */
    val extraBookings: Int = 0,
    val extraCents: Int = 0,
    /** The next plan up when it would cost no more than this plan and its extra bookings (P11), or null. */
    val betterPlan: String? = null,
)

@Serializable
data class PlanPrice(
    val plan: String, val name: String, val amountCents: Int, val currency: String, val interval: String, val features: List<String>,
)

@Serializable
data class BillingDto(
    val plan: String,
    val status: String,
    val usage: BillingUsage,
    val prices: List<PlanPrice>,
    /** The beta offer is on: a paid plan started now is 50% off for its first 12 months (P17, P18). */
    val betaOffer: Boolean = false,
)

private fun bookingsAMonth(plan: Plan) = "${"%,d".format(Locale.ROOT, plan.monthlyBookingLimit)} bookings a month"

val PLAN_PRICES = listOf(
    PlanPrice(
        Plan.FREE.wire, Plan.FREE.displayName, Plan.FREE.monthlyPriceCents, "EUR", "month",
        listOf(
            bookingsAMonth(Plan.FREE), "Unlimited staff and team members",
            "Online payments. We don't take a cut (Stripe charges a card fee)",
            "bookanything badge on your booking page", "Text reminders at 9c each (add a card)",
        ),
    ),
    PlanPrice(
        Plan.PRO.wire, Plan.PRO.displayName, Plan.PRO.monthlyPriceCents, "EUR", "month",
        listOf(
            bookingsAMonth(Plan.PRO), "Extra bookings EUR 2 for each ${ExtraBookings.BLOCK}",
            "Remove the bookanything badge",
        ),
    ),
    PlanPrice(
        Plan.BUSINESS.wire, Plan.BUSINESS.displayName, Plan.BUSINESS.monthlyPriceCents, "EUR", "month",
        listOf("Everything in ${Plan.PRO.displayName}", bookingsAMonth(Plan.BUSINESS), "Priority support", "Advanced reports"),
    ),
)

/** This month's usage for [business] with [used] bookings, at [now]. */
fun billingUsage(business: BusinessRow, used: Long, now: Instant): BillingUsage {
    val plan = business.limitPlan(now)
    val extra = if (plan.isPaid) ExtraBookings.count(used, plan.monthlyBookingLimit) else 0
    return BillingUsage(
        bookingsThisMonth = used.toInt(),
        limit = plan.monthlyBookingLimit,
        extraBookings = extra.toInt(),
        extraCents = ExtraBookings.cents(extra).toInt(),
        betterPlan = ExtraBookings.betterPlan(plan, used)?.wire,
    )
}

/**
 * What a business's AI credits pay for here: Bo (when offered) and the site builder (`SITES_ENABLED`). Null when neither
 * is: AI setup runs before the business exists, so it doesn't draw on them.
 */
fun aiCreditUses(assistant: Boolean, sites: Boolean): String? = when {
    assistant && sites -> "Bo and the website builder"
    assistant -> "Bo"
    sites -> "the website builder"
    else -> null
}

/** Whether the beta is on, for the website's beta pill and offer (docs/specs/pricing.md P18, website.md W13 to W15). */
@Serializable
data class BetaDto(val beta: Boolean)

/** `GET /v1/public/beta`: the beta is on while the beta coupon is set, so the pill, the offer and the coupon end together. */
internal fun Route.publicBetaRoutes(ctx: AppContext) {
    get("/beta") { call.respond(BetaDto(beta = ctx.config.stripe.betaCoupon != null)) }
}

/** The business's own bookanything plan: usage and prices, Stripe Billing checkout and portal. */
internal fun Route.billingRoutes(ctx: AppContext) {
    get("/billing") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val now = ctx.now()
        val used = ctx.db.read(access.businessId) { BookingSupport.monthlyBookingCount(it, access.business, now) }
        call.respond(
            BillingDto(
                plan = access.business.plan.wire,
                status = access.business.planStatus ?: "active",
                usage = billingUsage(access.business, used, now),
                betaOffer = ctx.config.stripe.betaCoupon != null,
                // Each plan's AI credits come from configuration (AI_CREDITS_*), listed for what this deployment offers.
                prices = PLAN_PRICES.map { p ->
                    val credits = ctx.config.ai.allowances.creditsFor(Plan.parse(p.plan))
                    val uses = aiCreditUses(ctx.assistantAvailable, ctx.config.sitesEnabled) ?: return@map p
                    p.copy(features = p.features + "${"%,d".format(Locale.ROOT, credits)} AI credits a month for $uses")
                },
            ),
        )
    }

    post("/billing/checkout") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val input = call.receiveBody<BillingCheckoutInput>()
        val plan = Plan.parseOrNull(input.plan)?.takeIf { it.isPaid } ?: throw Errors.field("plan", "Choose pro or business")
        val returnUrl = checkReturnUrl(ctx, input.returnUrl)
        val b = access.business
        if (b.hasPaidSubscription) {
            throw Errors.conflict("You already have a plan. You can change or cancel it in Billing.")
        }
        val session = withContext(Dispatchers.IO) { ctx.payments.createBillingCheckout(b, plan, returnUrl, access.user.email) }
        ctx.db.tx(b.id) {
            session.customerId?.let { id -> StripeAccountRepository.setCustomerIdIfMissing(it, b.id, id) }
            Audit.record(it, b.id, access.actor, "billing.checkout_started", "business", b.id, mapOf("plan" to plan.wire))
        }
        call.respond(UrlResponse(session.url))
    }

    post("/billing/portal") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val input = call.receiveBody<ReturnUrlInput>()
        val returnUrl = checkReturnUrl(ctx, input.returnUrl)
        call.respond(UrlResponse(withContext(Dispatchers.IO) { ctx.payments.createBillingPortal(access.business, returnUrl) }))
    }
}
