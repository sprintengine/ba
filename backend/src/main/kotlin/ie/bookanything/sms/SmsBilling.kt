package ie.bookanything.sms

import com.stripe.net.RequestOptions
import com.stripe.param.InvoiceCreateParams
import com.stripe.param.InvoiceItemCreateParams
import ie.bookanything.business.BusinessRepository
import ie.bookanything.db.Db
import ie.bookanything.db.query
import ie.bookanything.db.queryOne
import ie.bookanything.db.str
import ie.bookanything.db.update
import ie.bookanything.db.uuid
import ie.bookanything.notifications.NotificationKind
import ie.bookanything.notifications.Notify
import ie.bookanything.payments.StripeCardDeclinedException
import ie.bookanything.payments.StripeGateway
import ie.bookanything.payments.StripeRefusedException
import org.slf4j.LoggerFactory
import java.sql.Connection
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID

/** A month's texts on their own invoice, and whether the card paid it. */
data class SmsInvoice(val invoiceId: String, val paid: Boolean)

/** Where a month's texts are charged (docs/specs/sms.md S8). Each call takes an idempotency key, so a retry is safe. */
interface SmsCharger {
    /** A business with a plan: one pending invoice item, which Stripe adds to the plan's next invoice. Returns its id. */
    fun addToNextInvoice(customerId: String, month: YearMonth, texts: Long, cents: Long, key: String): String

    /** A business without a plan: an invoice of its own, finalized and charged to the card now. */
    fun invoiceNow(customerId: String, month: YearMonth, texts: Long, cents: Long, key: String): SmsInvoice

    /** Charges an open invoice for texts again, to the card [paymentMethod] that the owner just added. True when paid. */
    fun retry(invoiceId: String, paymentMethod: String): Boolean
}

class StripeSmsCharger(private val gateway: StripeGateway) : SmsCharger {
    private val log = LoggerFactory.getLogger(StripeSmsCharger::class.java)

    override fun addToNextInvoice(customerId: String, month: YearMonth, texts: Long, cents: Long, key: String): String =
        gateway.createInvoiceItem(item(customerId, month, texts, cents).build(), options("$key-item"))

    override fun invoiceNow(customerId: String, month: YearMonth, texts: Long, cents: Long, key: String): SmsInvoice {
        val invoice = gateway.createInvoice(
            InvoiceCreateParams.builder()
                .setCustomer(customerId)
                .setCurrency("eur")
                .setCollectionMethod(InvoiceCreateParams.CollectionMethod.CHARGE_AUTOMATICALLY)
                // Stripe keeps trying a card that fails, on its own schedule, as with a plan's invoice.
                .setAutoAdvance(true)
                // Only the texts: any other pending item waits for the invoice that it belongs to.
                .setPendingInvoiceItemsBehavior(InvoiceCreateParams.PendingInvoiceItemsBehavior.EXCLUDE)
                .setDescription("Text reminders in ${month.format(MONTH)}")
                .putMetadata("kind", KIND)
                .putMetadata("month", month.toString())
                .build(),
            options("$key-invoice"),
        )
        gateway.createInvoiceItem(item(customerId, month, texts, cents).setInvoice(invoice).build(), options("$key-item"))
        gateway.finalizeInvoice(invoice, options("$key-finalize"))
        return SmsInvoice(invoice, pay(invoice, "$key-pay"))
    }

    override fun retry(invoiceId: String, paymentMethod: String): Boolean =
        pay(invoiceId, "bookanything-sms-retry-$invoiceId-$paymentMethod")

    /** Whether the card paid [invoiceId]. A declined or refused card is a failed payment (S12), not an error. */
    private fun pay(invoiceId: String, key: String): Boolean = try {
        gateway.payInvoice(invoiceId, options(key)) == "paid"
    } catch (e: StripeCardDeclinedException) {
        log.info("invoice {} for texts declined: {}", invoiceId, e.declineCode)
        false
    } catch (e: StripeRefusedException) {
        log.info("invoice {} for texts refused: {}", invoiceId, e.stripeCode)
        false
    }

    private fun item(customerId: String, month: YearMonth, texts: Long, cents: Long) = InvoiceItemCreateParams.builder()
        .setCustomer(customerId)
        .setCurrency("eur")
        .setAmount(cents)
        // The beta coupon is 50% off the plan only (docs/specs/pricing.md P17): half of 9 cents is below what a text costs.
        .setDiscountable(false)
        .setDescription("Text reminders in ${month.format(MONTH)}: ${"%,d".format(Locale.ROOT, texts)} at 9 cents each")
        .putMetadata("kind", KIND)
        .putMetadata("month", month.toString())

    private fun options(key: String) = RequestOptions.builder().setIdempotencyKey(key).build()

    companion object {
        /** The `kind` in the metadata of an invoice for texts, which the webhook looks for. */
        const val KIND = "sms"
        private val MONTH: DateTimeFormatter = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH)
    }
}

/**
 * Bills each business's texts once its calendar month has ended in its time zone (docs/specs/sms.md S8, S9). It counts
 * the texts that Twilio accepted that month. A business with a plan gets one invoice item on the plan's next invoice,
 * which keeps the plan's subscription at one item. A business on Free gets an invoice of its own, charged to its card
 * at once. Each month is billed once: `sms_charges` records it.
 */
class SmsBilling(private val db: Db, private val clock: Clock, private val charger: SmsCharger?) {
    private val log = LoggerFactory.getLogger(SmsBilling::class.java)

    /** A periodic task. Returns how many businesses were charged. */
    fun run(): Int {
        val charger = charger ?: return 0
        val now = clock.instant()
        // Businesses that sent texts lately: the last two months, in any time zone, fall inside 70 days.
        val ids = db.txBlocking { conn ->
            conn.query(
                "SELECT DISTINCT business_id FROM sms_messages WHERE status = 'accepted' AND created_at >= ?",
                now.minus(Duration.ofDays(LOOKBACK_DAYS)),
            ) { it.uuid("business_id") }
        }
        // One business's failure, such as a Stripe error, must not stop the others. Its month stays unbilled, so the next
        // run tries it again with the same idempotency keys.
        return ids.count { id ->
            runCatching { bill(id, now, charger) }
                .onFailure { log.warn("texts of business {} not billed", id, it) }
                .getOrDefault(false)
        }
    }

    private fun bill(businessId: UUID, now: Instant, charger: SmsCharger): Boolean = db.txBlocking(businessId) { conn ->
        val business = BusinessRepository.findById(conn, businessId) ?: return@txBlocking false
        val thisMonth = YearMonth.from(now.atZone(business.zone))
        val month = thisMonth.minusMonths(1)
        val end = thisMonth.atDay(1).atStartOfDay(business.zone).toInstant()
        // An hour after midnight, so that a reminder sent at the end of the month has been recorded.
        if (now < end.plus(SETTLE) || SmsCharges.exists(conn, businessId, month)) return@txBlocking false
        val start = month.atDay(1).atStartOfDay(business.zone).toInstant()
        val texts = SmsRepository.acceptedBetween(conn, businessId, start, end)
        val cents = texts * SmsPricing.CENTS
        val customer = business.stripeCustomerId
        if (texts == 0L || customer == null) {
            // A card is saved on a customer, so a business that sent texts always has one: this is only a safeguard.
            if (texts > 0) log.error("business {} sent {} texts in {} but has no Stripe customer", businessId, texts, month)
            SmsCharges.insert(conn, businessId, month, texts, cents, null, null, paid = true, now)
            return@txBlocking false
        }
        val key = "bookanything-sms-$businessId-$month"
        if (business.hasPaidSubscription) {
            val item = charger.addToNextInvoice(customer, month, texts, cents, key)
            SmsCharges.insert(conn, businessId, month, texts, cents, item, null, paid = true, now)
        } else {
            val invoice = charger.invoiceNow(customer, month, texts, cents, key)
            SmsCharges.insert(conn, businessId, month, texts, cents, null, invoice.invoiceId, invoice.paid, now)
            if (!invoice.paid) SmsPayments.failed(conn, businessId, now)
        }
        true
    }

    private companion object {
        val SETTLE: Duration = Duration.ofHours(1)
        const val LOOKBACK_DAYS = 70L
    }
}

/** A payment for texts that failed or went through (S12). */
object SmsPayments {
    /** Stops texts and emails the owners, once for each failure. */
    fun failed(conn: Connection, businessId: UUID, at: Instant) {
        if (SmsRepository.markPaymentFailed(conn, businessId, at) > 0) {
            Notify.business(conn, NotificationKind.SMS_PAYMENT_FAILED, businessId)
        }
    }

    /** The invoice for texts was paid: texts start again, unless another one is still unpaid. */
    fun paid(conn: Connection, businessId: UUID, invoiceId: String, at: Instant) {
        SmsCharges.markPaid(conn, businessId, invoiceId)
        if (SmsCharges.unpaid(conn, businessId).isEmpty()) SmsRepository.clearPaymentFailed(conn, businessId, at)
    }
}

object SmsCharges {
    fun exists(conn: Connection, businessId: UUID, month: YearMonth): Boolean = conn.queryOne(
        "SELECT 1 AS one FROM sms_charges WHERE business_id = ? AND month = ?",
        businessId, month.atDay(1),
    ) { true } ?: false

    @Suppress("LongParameterList") // One column each.
    fun insert(
        conn: Connection,
        businessId: UUID,
        month: YearMonth,
        texts: Long,
        cents: Long,
        itemId: String?,
        invoiceId: String?,
        paid: Boolean,
        at: Instant,
    ) {
        conn.update(
            "INSERT INTO sms_charges (business_id, month, texts, cents, stripe_invoice_item_id, stripe_invoice_id, paid, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            businessId, month.atDay(1), texts.toInt(), cents.toInt(), itemId, invoiceId, paid, at,
        )
    }

    /** The business's own invoices for texts that are still unpaid. */
    fun unpaid(conn: Connection, businessId: UUID): List<String> = conn.query(
        "SELECT stripe_invoice_id FROM sms_charges WHERE business_id = ? AND stripe_invoice_id IS NOT NULL AND NOT paid",
        businessId,
    ) { it.str("stripe_invoice_id") }

    fun isPaid(conn: Connection, invoiceId: String): Boolean = conn.queryOne(
        "SELECT paid FROM sms_charges WHERE stripe_invoice_id = ?", invoiceId,
    ) { it.getBoolean("paid") } ?: false

    fun markPaid(conn: Connection, businessId: UUID, invoiceId: String): Int = conn.update(
        "UPDATE sms_charges SET paid = true WHERE business_id = ? AND stripe_invoice_id = ?",
        businessId, invoiceId,
    )

    /** The business that an invoice for texts belongs to, or null when it isn't one of ours. */
    fun businessOf(conn: Connection, invoiceId: String): UUID? = conn.queryOne(
        "SELECT business_id FROM sms_charges WHERE stripe_invoice_id = ?", invoiceId,
    ) { it.uuid("business_id") }
}
