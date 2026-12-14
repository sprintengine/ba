package ie.bookanything.sms

import ie.bookanything.AppContext
import ie.bookanything.audit.Audit
import ie.bookanything.auth.Role
import ie.bookanything.business.BusinessRow
import ie.bookanything.businessAccess
import ie.bookanything.http.Errors
import ie.bookanything.http.RateLimiter
import ie.bookanything.http.receiveBody
import ie.bookanything.payments.UrlResponse
import ie.bookanything.payments.checkReturnUrl
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.patch
import io.ktor.server.routing.post
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import java.sql.Connection
import java.time.Instant
import java.time.YearMonth

@Serializable
data class SmsCardDto(val brand: String?, val last4: String?)

/** A business's text reminders, as the owner sees them in the billing settings (docs/specs/sms.md). */
@Serializable
data class SmsDto(
    /** Whether this server can send texts and save cards: Twilio and Stripe are both set up. */
    val available: Boolean,
    val enabled: Boolean,
    val capCents: Int,
    val card: SmsCardDto?,
    /** A payment for texts failed, so texts are stopped until the card is fixed (S12). */
    val paymentFailed: Boolean,
    /** What each text costs (S7). */
    val priceCents: Int,
    /** Texts that went out this month, and what they cost so far. */
    val textsThisMonth: Int,
    val centsThisMonth: Int,
)

@Serializable
data class SmsCardInput(val capCents: Int, val returnUrl: String)

@Serializable
data class SmsCardConfirmInput(val sessionId: String)

@Serializable
data class SmsUpdateInput(val enabled: Boolean, val capCents: Int)

/** The owner switches texts on with a card, sets the cap and sees this month's texts (S1 to S3). */
fun Route.smsRoutes(ctx: AppContext) {
    get("/sms") {
        val access = call.businessAccess(ctx, Role.OWNER)
        call.respond(ctx.db.read(access.businessId) { smsDto(ctx, it, access.business, ctx.now()) })
    }

    post("/sms/card") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val input = call.receiveBody<SmsCardInput>()
        val cap = checkCap(input.capCents)
        val returnUrl = checkReturnUrl(ctx, input.returnUrl)
        if (!ctx.sms.enabled) throw Errors.conflict("Text reminders aren't available on this server yet.")
        val url = withContext(Dispatchers.IO) { ctx.smsCards.checkout(access.business, cap, returnUrl, access.user.email) }
        call.respond(UrlResponse(url))
    }

    // The owner back from Checkout: the card is saved now rather than when Stripe's webhook arrives.
    post("/sms/card/confirm") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val input = call.receiveBody<SmsCardConfirmInput>()
        withContext(Dispatchers.IO) { ctx.smsCards.confirm(input.sessionId, expected = access.businessId) }
        call.respond(ctx.db.read(access.businessId) { smsDto(ctx, it, access.business, ctx.now()) })
    }

    patch("/sms") {
        val access = call.businessAccess(ctx, Role.OWNER)
        val input = call.receiveBody<SmsUpdateInput>()
        val cap = checkCap(input.capCents)
        val dto = ctx.db.tx(access.businessId) { conn ->
            if (SmsRepository.update(conn, access.businessId, input.enabled, cap, ctx.now()) == 0) {
                throw Errors.conflict("Add a card to switch text reminders on.")
            }
            Audit.record(
                conn, access.businessId, access.actor, "sms.settings_updated", "business", access.businessId,
                mapOf("enabled" to input.enabled, "capCents" to cap),
            )
            smsDto(ctx, conn, access.business, ctx.now())
        }
        call.respond(dto)
    }
}

private fun checkCap(cents: Int): Int {
    if (cents !in SmsPricing.MIN_CAP_CENTS..SmsPricing.MAX_CAP_CENTS) {
        throw Errors.field("capCents", "Must be between €${SmsPricing.MIN_CAP_CENTS / 100} and €${SmsPricing.MAX_CAP_CENTS / 100}")
    }
    return cents
}

private fun smsDto(ctx: AppContext, conn: Connection, business: BusinessRow, now: Instant): SmsDto {
    val s = SmsRepository.settings(conn, business.id)
    val month = YearMonth.from(now.atZone(business.zone))
    val start = month.atDay(1).atStartOfDay(business.zone).toInstant()
    val end = month.plusMonths(1).atDay(1).atStartOfDay(business.zone).toInstant()
    val texts = SmsRepository.acceptedBetween(conn, business.id, start, end).toInt()
    return SmsDto(
        available = ctx.sms.enabled && ctx.config.stripe.secretKey != null,
        enabled = s.enabled && s.paymentMethodId != null,
        capCents = s.capCents,
        card = s.paymentMethodId?.let { SmsCardDto(s.cardBrand, s.cardLast4) },
        paymentFailed = s.paymentFailedAt != null || (s.enabled && business.planStatus == "past_due"),
        priceCents = SmsPricing.CENTS,
        textsThisMonth = texts,
        centsThisMonth = texts * SmsPricing.CENTS,
    )
}

@Serializable
data class ShortLinkDto(val token: String)

/** A text's short link, swapped by the website for the booking's manage link (S5). Rate limited like the manage page. */
fun Route.publicShortLinkRoutes(ctx: AppContext) {
    get("/short-links/{code}") {
        ctx.rateLimiter.check(call, RateLimiter.MANAGE, ctx.now())
        val code = call.parameters["code"].orEmpty()
        val booking = ctx.db.read { ShortLinks.booking(it, code) } ?: throw Errors.notFound("Link")
        call.respond(ShortLinkDto(ctx.tokens.manageToken(booking)))
    }
}
