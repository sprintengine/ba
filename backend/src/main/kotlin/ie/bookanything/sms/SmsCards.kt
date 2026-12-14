package ie.bookanything.sms

import com.stripe.net.RequestOptions
import com.stripe.param.CustomerCreateParams
import com.stripe.param.checkout.SessionCreateParams
import ie.bookanything.audit.Actor
import ie.bookanything.audit.Audit
import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.BusinessRow
import ie.bookanything.db.Db
import ie.bookanything.http.Errors
import ie.bookanything.jobs.Job
import ie.bookanything.jobs.JobQueue
import ie.bookanything.payments.StripeAccountRepository
import ie.bookanything.payments.StripeGateway
import ie.bookanything.payments.StripePaymentProvider
import ie.bookanything.payments.StripeSetupCard
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory
import java.sql.Connection
import java.time.Clock
import java.util.UUID

/**
 * The card that pays for a business's texts (docs/specs/sms.md S1 to S3). The owner adds it through Checkout in setup
 * mode, which saves it in Stripe for later payments and takes no money (S2). Every plan can add one, Free included, so
 * a business without a plan gets a Stripe customer here. Once the card is saved, texts are on with the cap that the owner
 * chose.
 */
class SmsCards(private val db: Db, private val clock: Clock, private val gateway: StripeGateway?, private val charger: SmsCharger?) {
    private val log = LoggerFactory.getLogger(SmsCards::class.java)

    /** The Checkout page where the owner adds the card. [capCents] is applied once the card is saved. */
    fun checkout(business: BusinessRow, capCents: Int, returnUrl: String, ownerEmail: String?): String {
        val gateway = gateway ?: throw Errors.paymentsNotConfigured("Text reminders need Stripe on this server.")
        val customer = business.stripeCustomerId ?: gateway.createCustomer(
            CustomerCreateParams.builder()
                .setName(business.name)
                .apply { (ownerEmail ?: business.contactEmail)?.let { setEmail(it) } }
                .putMetadata("businessId", business.id.toString())
                .putMetadata("slug", business.slug)
                .build(),
            // The same key as plan billing's, so that the business only ever has one customer.
            RequestOptions.builder().setIdempotencyKey("bookanything-customer-${business.id}").build(),
        ).also { id -> db.txBlocking(business.id) { StripeAccountRepository.setCustomerIdIfMissing(it, business.id, id) } }
        val session = gateway.createCheckoutSession(
            SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.SETUP)
                .setCurrency("eur")
                .setCustomer(customer)
                .addPaymentMethodType(SessionCreateParams.PaymentMethodType.CARD)
                .setClientReferenceId(business.id.toString())
                .putMetadata("kind", KIND)
                .putMetadata("businessId", business.id.toString())
                .putMetadata("capCents", capCents.toString())
                .setSetupIntentData(
                    SessionCreateParams.SetupIntentData.builder()
                        .putMetadata("kind", KIND)
                        .putMetadata("businessId", business.id.toString())
                        .build(),
                )
                .setSuccessUrl(StripePaymentProvider.withQuery(returnUrl, "texts=success&session_id={CHECKOUT_SESSION_ID}"))
                .setCancelUrl(StripePaymentProvider.withQuery(returnUrl, "texts=cancelled"))
                .build(),
            // A new session each time: setting up a card takes no money, so two sessions do no harm.
            RequestOptions.builder().setIdempotencyKey("bookanything-sms-card-${business.id}-${UUID.randomUUID()}").build(),
        )
        return session.url ?: throw Errors.providerError()
    }

    /**
     * Saves the card from a finished setup session, from the owner's return ([expected] is their business) or from the
     * webhook. Safe to run more than once. Returns whether a card was saved. An unpaid invoice for texts is charged to
     * the new card at once (S12).
     */
    fun confirm(sessionId: String, expected: UUID? = null): Boolean {
        val gateway = gateway ?: return false
        val card = gateway.retrieveSetupCard(sessionId) ?: return false
        val businessId = businessOf(card, expected) ?: return false
        val method = card.paymentMethod ?: return false
        val customer = card.customer ?: return false
        val business = db.txBlocking(businessId, readOnly = true) { BusinessRepository.findById(it, businessId) } ?: return false
        if (business.stripeCustomerId != customer) {
            log.warn("setup session {} is for customer {}, not business {}'s", sessionId, customer, businessId)
            return false
        }
        // The card that invoices are charged to: a business without a plan has no other.
        val defaultKey = RequestOptions.builder().setIdempotencyKey("bookanything-sms-default-$method").build()
        gateway.setDefaultPaymentMethod(customer, method, defaultKey)
        val cap = card.metadata["capCents"]?.toIntOrNull()?.coerceIn(SmsPricing.MIN_CAP_CENTS, SmsPricing.MAX_CAP_CENTS)
            ?: SmsPricing.DEFAULT_CAP_CENTS
        val unpaid = db.txBlocking(businessId) { conn ->
            // A replay of the same session leaves alone a cap that the owner has changed since.
            if (SmsRepository.settings(conn, businessId).paymentMethodId != method) {
                SmsRepository.saveCard(conn, businessId, method, card.brand, card.last4, cap, clock.instant())
                Audit.record(conn, businessId, Actor.SYSTEM, "sms.card_added", "business", businessId, mapOf("capCents" to cap))
            }
            SmsCharges.unpaid(conn, businessId)
        }
        unpaid.forEach { invoice -> retry(businessId, invoice, method) }
        return true
    }

    /** The business that a finished setup session for texts belongs to, when it is [expected] (or any business). */
    private fun businessOf(card: StripeSetupCard, expected: UUID?): UUID? {
        if (card.metadata["kind"] != KIND || card.status != "complete") return null
        val businessId = card.metadata["businessId"]?.let { runCatching { UUID.fromString(it) }.getOrNull() } ?: return null
        return businessId.takeIf { expected == null || it == expected }
    }

    private fun retry(businessId: UUID, invoiceId: String, method: String) {
        val charger = charger ?: return
        val paid = runCatching { charger.retry(invoiceId, method) }
            .onFailure { log.warn("invoice {} for texts not charged to the new card", invoiceId, it) }
            .getOrNull() ?: return
        db.txBlocking(businessId) { conn ->
            val now = clock.instant()
            if (paid) SmsPayments.paid(conn, businessId, invoiceId, now) else SmsPayments.failed(conn, businessId, now)
        }
    }

    /** The job that the webhook queues for a finished setup session ([enqueue]). */
    fun handle(job: Job) {
        val sessionId = job.payload["sessionId"]?.jsonPrimitive?.content ?: return
        confirm(sessionId)
    }

    companion object {
        /** The `kind` in a setup session's metadata. */
        const val KIND = "sms_card"
        const val JOB_KIND = "sms_card"

        /** Queues saving the card of a finished setup session, which needs Stripe and so runs outside the webhook's transaction. */
        fun enqueue(conn: Connection, sessionId: String) {
            JobQueue.enqueue(conn, JOB_KIND, JsonObject(mapOf("sessionId" to JsonPrimitive(sessionId))))
        }
    }
}
