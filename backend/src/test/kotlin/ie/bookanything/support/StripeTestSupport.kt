package ie.bookanything.support

import com.stripe.net.RequestOptions
import com.stripe.param.AccountCreateParams
import com.stripe.param.AccountLinkCreateParams
import com.stripe.param.CustomerCreateParams
import com.stripe.param.InvoiceCreateParams
import com.stripe.param.InvoiceItemCreateParams
import com.stripe.param.RefundCreateParams
import com.stripe.param.billing.MeterEventCreateParams
import com.stripe.param.checkout.SessionCreateParams
import ie.bookanything.config.StripeConfig
import ie.bookanything.http.Errors
import ie.bookanything.payments.StripeAccountState
import ie.bookanything.payments.StripeCardDeclinedException
import ie.bookanything.payments.StripeGateway
import ie.bookanything.payments.StripeInvoicePayment
import ie.bookanything.payments.StripeOAuthConnection
import ie.bookanything.payments.StripeOAuthError
import ie.bookanything.payments.StripeRefundRef
import ie.bookanything.payments.StripeRefusedException
import ie.bookanything.payments.StripeSessionRef
import ie.bookanything.payments.StripeSetupCard
import ie.bookanything.payments.StripeSubscription
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Semaphore
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import com.stripe.param.billingportal.SessionCreateParams as PortalSessionCreateParams

/** Records every Stripe call; no network. */
class FakeStripeGateway : StripeGateway {
    data class Call<P>(val params: P, val options: RequestOptions?)

    val accounts = CopyOnWriteArrayList<Call<AccountCreateParams>>()
    val accountLinks = CopyOnWriteArrayList<AccountLinkCreateParams>()
    val sessions = CopyOnWriteArrayList<Call<SessionCreateParams>>()
    val refunds = CopyOnWriteArrayList<Call<RefundCreateParams>>()
    val customers = CopyOnWriteArrayList<Call<CustomerCreateParams>>()
    val portals = CopyOnWriteArrayList<PortalSessionCreateParams>()
    val meterEvents = CopyOnWriteArrayList<MeterEventCreateParams>()
    val invoiceItems = CopyOnWriteArrayList<Call<InvoiceItemCreateParams>>()
    val expired = CopyOnWriteArrayList<Call<String>>()

    /** Checkout Session statuses a test has set ("complete", "expired"); others are "open". */
    val sessionStatus = ConcurrentHashMap<String, String>()
    private val seq = AtomicInteger(0)

    /** Ids unique across gateways (and so across tests, which share the database), as Stripe's are. */
    private val run = UUID.randomUUID().toString().take(8)
    private fun next() = "${run}_${seq.incrementAndGet()}"

    var accountState = StripeAccountState("acct_fake", chargesEnabled = true, detailsSubmitted = true)

    /** Per-account states a test has set (country, currency); others are [accountState]. */
    val accountStates = ConcurrentHashMap<String, StripeAccountState>()

    /** Connect OAuth: the account each authorization code connects. A code works once, as at Stripe. */
    val oauthCodes = ConcurrentHashMap<String, String>()
    val oauthExchanges = CopyOnWriteArrayList<String>()

    /** Accounts deauthorized, as (client id, account id); [connectedAccounts] are those still connected by OAuth. */
    val deauthorized = CopyOnWriteArrayList<Pair<String, String>>()
    val connectedAccounts: MutableSet<String> = ConcurrentHashMap.newKeySet()

    /** Gives [account] an authorization code, as Stripe's OAuth page does once its owner allows the connection. */
    fun authorize(account: String, code: String = "ac_${next()}"): String {
        oauthCodes[code] = account
        return code
    }

    /** Number of upcoming refund calls that fail like a Stripe outage. */
    val failRefunds = AtomicInteger(0)

    /** Number of upcoming refund calls Stripe refuses for good (as for a charge on an account we can no longer reach). */
    val refuseRefunds = AtomicInteger(0)
    var refusalCode = "account_invalid"
    var refundStatus = "succeeded"
    var refundFailureReason: String? = null

    /** Number of upcoming checkout creations that fail like a Stripe outage. */
    val failCheckouts = AtomicInteger(0)

    /**
     * A slow Stripe: while set, checkout creations and refunds wait on it (up to 30 s) after signalling [entered], so a
     * test can act while a request is inside the Stripe call.
     */
    @Volatile var gate: CountDownLatch? = null
    val entered = Semaphore(0)

    private fun pass() {
        val g = gate ?: return
        entered.release()
        g.await(GATE_SECONDS, TimeUnit.SECONDS)
    }

    /** Accounts created with each idempotency key: the same key gives the same account, as at Stripe. */
    private val accountsByKey = ConcurrentHashMap<String, String>()

    /** The metadata each created account was given, read back by [retrieveAccount]. */
    private val createdMetadata = ConcurrentHashMap<String, Map<String, String>>()

    /** Accounts deleted ([deleteAccount]), in order. */
    val deletedAccounts = CopyOnWriteArrayList<String>()

    /** Number of upcoming account deletions that fail like a Stripe outage. */
    val failAccountDeletes = AtomicInteger(0)

    override fun createAccount(params: AccountCreateParams, options: RequestOptions): String {
        accounts.add(Call(params, options))
        // The SDK types metadata loosely (it may be an "unset" marker): ours is always a map of strings.
        val metadata = (params.metadata as? Map<*, *>).orEmpty().entries.associate { (k, v) -> k.toString() to v.toString() }
        val create = {
            val id = "acct_new_${next()}"
            createdMetadata[id] = metadata
            id
        }
        return options.idempotencyKey?.let { accountsByKey.computeIfAbsent(it) { create() } } ?: create()
    }

    override fun deleteAccount(accountId: String): Boolean {
        if (failAccountDeletes.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        if (accountId in deletedAccounts) return false
        deletedAccounts.add(accountId)
        return true
    }

    /** Number of upcoming account reads that fail like a Stripe outage. */
    val failAccountReads = AtomicInteger(0)

    override fun retrieveAccount(accountId: String): StripeAccountState {
        if (failAccountReads.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        if (accountId in deletedAccounts) throw StripeRefusedException("resource_missing")
        val state = accountStates[accountId] ?: accountState.copy(id = accountId)
        return if (state.metadata.isEmpty()) state.copy(metadata = createdMetadata[accountId].orEmpty()) else state
    }
    override fun exchangeOAuthCode(code: String): StripeOAuthConnection {
        oauthExchanges.add(code)
        val account = oauthCodes.remove(code) ?: throw StripeOAuthError("invalid_grant")
        connectedAccounts.add(account)
        return StripeOAuthConnection(account, livemode = false)
    }
    override fun deauthorizeAccount(clientId: String, accountId: String): Boolean {
        deauthorized.add(clientId to accountId)
        return connectedAccounts.remove(accountId)
    }
    override fun createAccountLink(params: AccountLinkCreateParams): String {
        accountLinks.add(params); return "https://connect.stripe.test/setup/${params.account}"
    }
    override fun createCheckoutSession(params: SessionCreateParams, options: RequestOptions): StripeSessionRef {
        pass()
        if (failCheckouts.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        sessions.add(Call(params, options))
        val id = "cs_test_${next()}"
        return StripeSessionRef(id, "https://checkout.stripe.test/c/pay/$id", null)
    }

    /** Sessions a test has the customer pay (Checkout's own page): what reading them back reports. */
    val paidSessions = ConcurrentHashMap<String, StripeSessionRef>()

    /** The customer pays [sessionId] at Checkout: reading it back says so. */
    fun pay(sessionId: String, amount: Long, currency: String = "eur", paymentIntent: String = "pi_for_$sessionId") {
        paidSessions[sessionId] = StripeSessionRef(sessionId, null, paymentIntent, "complete", "paid", amount, currency)
        sessionStatus[sessionId] = "complete"
    }

    /** Number of upcoming session reads Stripe refuses (as for an account we can no longer reach). */
    val refuseSessionReads = AtomicInteger(0)
    val sessionReads = CopyOnWriteArrayList<String>()

    override fun retrieveCheckoutSession(sessionId: String, options: RequestOptions): StripeSessionRef {
        sessionReads.add(sessionId)
        if (refuseSessionReads.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw StripeRefusedException("account_invalid")
        return paidSessions[sessionId] ?: StripeSessionRef(sessionId, null, "pi_for_$sessionId", sessionStatus[sessionId] ?: "open")
    }
    override fun expireCheckoutSession(sessionId: String, options: RequestOptions): StripeSessionRef {
        expired.add(Call(sessionId, options))
        sessionStatus[sessionId] = "expired"
        return StripeSessionRef(sessionId, null, null, "expired")
    }
    override fun createRefund(params: RefundCreateParams, options: RequestOptions): StripeRefundRef {
        pass()
        if (failRefunds.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        if (refuseRefunds.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw StripeRefusedException(refusalCode)
        refunds.add(Call(params, options))
        return StripeRefundRef("re_${next()}", refundStatus, refundFailureReason)
    }
    override fun createCustomer(params: CustomerCreateParams, options: RequestOptions): String {
        customers.add(Call(params, options)); return "cus_${next()}"
    }
    override fun createPortalSession(params: PortalSessionCreateParams): String {
        portals.add(params); return "https://billing.stripe.test/p/session/${params.customer}"
    }

    /**
     * Subscriptions as Stripe has them now, as a test sets them; else as the latest platform subscription event sent
     * ([observe]) described it; else none.
     */
    val subscriptions = ConcurrentHashMap<String, StripeSubscription>()
    private val sentSubscriptions = ConcurrentHashMap<String, StripeSubscription>()

    /** Called with each webhook a test sends: a platform subscription event is what Stripe has now, unless a test set it. */
    fun observe(payload: String) {
        val event = runCatching { Json.parseToJsonElement(payload).jsonObject }.getOrNull() ?: return
        val type = event["type"]?.jsonPrimitive?.content.orEmpty()
        if (!type.startsWith("customer.subscription.") || event["account"]?.let { it !is JsonNull } == true) return
        val sub = event["data"]?.jsonObject?.get("object")?.jsonObject ?: return
        fun str(o: JsonObject, key: String) = (o[key] as? JsonPrimitive)?.takeIf { it.isString }?.content
        val id = str(sub, "id") ?: return
        sentSubscriptions[id] = StripeSubscription(
            id, str(sub, "status").orEmpty(), str(sub, "customer"),
            (sub["items"]?.jsonObject?.get("data") as? JsonArray).orEmpty()
                .mapNotNull { (it as? JsonObject)?.get("price")?.jsonObject?.let { p -> str(p, "id") } },
            (sub["metadata"] as? JsonObject).orEmpty().mapNotNull { (k, v) -> (v as? JsonPrimitive)?.content?.let { k to it } }.toMap(),
            str(sub, "latest_invoice"),
        )
    }
    val cancelledSubscriptions = CopyOnWriteArrayList<Call<String>>()

    /** The paid payments of each invoice a test has set. */
    val invoicePayments = ConcurrentHashMap<String, List<StripeInvoicePayment>>()

    /** Reads of subscriptions that fail as unreachable, then refused (`refusalCode`), counted down. */
    val failSubscriptionReads = AtomicInteger(0)
    val refuseSubscriptionReads = AtomicInteger(0)

    /** Subscriptions every read of which is refused (`refusalCode`). */
    val unreadableSubscriptions: MutableSet<String> = ConcurrentHashMap.newKeySet()

    /** Subscriptions every read of which fails as unreachable. */
    val failingSubscriptions: MutableSet<String> = ConcurrentHashMap.newKeySet()

    override fun retrieveSubscription(subscriptionId: String): StripeSubscription? {
        if (failSubscriptionReads.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        if (refuseSubscriptionReads.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw StripeRefusedException(refusalCode)
        if (subscriptionId in unreadableSubscriptions) throw StripeRefusedException(refusalCode)
        if (subscriptionId in failingSubscriptions) throw Errors.providerError()
        return subscriptions[subscriptionId] ?: sentSubscriptions[subscriptionId]
    }

    /** Cancels refused (`refusalCode`), and invoice payment lists that fail as unreachable, counted down. */
    val refuseCancels = AtomicInteger(0)
    val failInvoicePayments = AtomicInteger(0)

    override fun cancelSubscription(subscriptionId: String, idempotencyKey: String) {
        if (refuseCancels.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw StripeRefusedException(refusalCode)
        cancelledSubscriptions.add(Call(subscriptionId, RequestOptions.builder().setIdempotencyKey(idempotencyKey).build()))
        (subscriptions[subscriptionId] ?: sentSubscriptions[subscriptionId])?.let {
            subscriptions[subscriptionId] =
                it.copy(status = "canceled")
        }
    }
    override fun invoicePayments(invoiceId: String): List<StripeInvoicePayment> {
        if (failInvoicePayments.getAndUpdate { if (it > 0) it - 1 else 0 } > 0) throw Errors.providerError()
        return invoicePayments[invoiceId].orEmpty()
    }

    override fun createMeterEvent(params: MeterEventCreateParams) {
        meterEvents.add(params)
    }

    override fun createInvoiceItem(params: InvoiceItemCreateParams, options: RequestOptions): String {
        invoiceItems.add(Call(params, options)); return "ii_${next()}"
    }

    /** The cards that setup sessions saved, as a test sets them: what [retrieveSetupCard] reads back. */
    val setupCards = ConcurrentHashMap<String, StripeSetupCard>()
    val defaultPaymentMethods = CopyOnWriteArrayList<Pair<String, String>>()
    val invoices = CopyOnWriteArrayList<Call<InvoiceCreateParams>>()
    val finalized = CopyOnWriteArrayList<String>()

    /** Invoice payments, as (invoice, idempotency key). */
    val invoicePays = CopyOnWriteArrayList<Pair<String, String?>>()

    /** Customers whose card is declined for the next invoice payment (once each). */
    val declineCustomers: MutableSet<String> = ConcurrentHashMap.newKeySet()
    private val invoiceCustomers = ConcurrentHashMap<String, String>()

    /** The owner finishes a setup session at Checkout with a card: reading it back says so. */
    fun saveCard(sessionId: String, customer: String, metadata: Map<String, String>, method: String = "pm_${next()}"): String {
        setupCards[sessionId] = StripeSetupCard(sessionId, "complete", customer, method, "visa", "4242", metadata)
        return method
    }

    override fun retrieveSetupCard(sessionId: String): StripeSetupCard? = setupCards[sessionId]

    override fun setDefaultPaymentMethod(customerId: String, paymentMethod: String, options: RequestOptions) {
        defaultPaymentMethods.add(customerId to paymentMethod)
    }

    override fun createInvoice(params: InvoiceCreateParams, options: RequestOptions): String {
        invoices.add(Call(params, options))
        return "in_${next()}".also { invoiceCustomers[it] = params.customer }
    }

    override fun finalizeInvoice(invoiceId: String, options: RequestOptions) {
        finalized.add(invoiceId)
    }

    override fun payInvoice(invoiceId: String, options: RequestOptions): String? {
        invoicePays.add(invoiceId to options.idempotencyKey)
        if (invoiceCustomers[invoiceId]?.let(declineCustomers::remove) == true) throw StripeCardDeclinedException("insufficient_funds")
        return "paid"
    }
}

object StripeTest {
    const val WEBHOOK_SECRET = "whsec_test_platform_secret"
    const val CONNECT_SECRET = "whsec_test_connect_secret"
    const val CLIENT_ID = "ca_test_platform"
    val config = StripeConfig(
        "sk_test_fake", WEBHOOK_SECRET, CONNECT_SECRET, "price_pro_test", "price_business_test", connectClientId = CLIENT_ID,
    )

    /** A `Stripe-Signature` header exactly as Stripe computes it (HMAC-SHA256 over "t.payload"). */
    fun signature(payload: String, secret: String = WEBHOOK_SECRET, timestamp: Long = System.currentTimeMillis() / 1000): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(secret.toByteArray(), "HmacSHA256"))
        val hex = mac.doFinal("$timestamp.$payload".toByteArray()).joinToString("") { "%02x".format(Locale.ROOT, it) }
        return "t=$timestamp,v1=$hex"
    }

    private val eventSeq = AtomicInteger(0)

    fun event(
        type: String, obj: Map<String, Any?>, account: String? = null,
        id: String = "evt_test_${System.nanoTime()}_${eventSeq.incrementAndGet()}",
    ): String =
        jsonOf(
            "id" to id, "object" to "event", "api_version" to "2025-09-30.clover", "created" to System.currentTimeMillis() / 1000,
            "type" to type, "account" to account, "livemode" to false, "pending_webhooks" to 1,
            "data" to mapOf("object" to obj),
        )
}

/** How long a request waits inside a gated (slow) fake Stripe call at most. */
private const val GATE_SECONDS = 30L
