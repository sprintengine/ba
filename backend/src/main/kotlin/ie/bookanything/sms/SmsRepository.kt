package ie.bookanything.sms

import ie.bookanything.db.count
import ie.bookanything.db.instantOrNull
import ie.bookanything.db.int
import ie.bookanything.db.queryOne
import ie.bookanything.db.strOrNull
import ie.bookanything.db.update
import java.sql.Connection
import java.time.Instant
import java.time.YearMonth
import java.util.UUID

/**
 * A business's text reminders (docs/specs/sms.md): whether they are on, the monthly cap, the card that pays for them
 * and whether a payment for them failed.
 */
data class SmsSettings(
    val enabled: Boolean,
    val capCents: Int,
    val paymentMethodId: String?,
    val cardBrand: String?,
    val cardLast4: String?,
    /** When a payment for texts last failed (S12). Texts stop until the card is fixed or the invoice is paid. */
    val paymentFailedAt: Instant?,
) {
    companion object {
        /** Before the owner switches them on: off, with the default cap of EUR 20 (S3). */
        val OFF = SmsSettings(false, SmsPricing.DEFAULT_CAP_CENTS, null, null, null, null)
    }
}

object SmsRepository {
    fun settings(conn: Connection, businessId: UUID): SmsSettings = conn.queryOne(
        "SELECT enabled, cap_cents, payment_method_id, card_brand, card_last4, payment_failed_at FROM sms_settings WHERE business_id = ?",
        businessId,
    ) {
        SmsSettings(
            it.getBoolean("enabled"), it.int("cap_cents"), it.strOrNull("payment_method_id"), it.strOrNull("card_brand"),
            it.strOrNull("card_last4"), it.instantOrNull("payment_failed_at"),
        )
    } ?: SmsSettings.OFF

    /** Saves the card from Checkout and switches texts on with [capCents] (S1 to S3). A new card clears a failure (S12). */
    fun saveCard(conn: Connection, businessId: UUID, paymentMethodId: String, brand: String?, last4: String?, capCents: Int, at: Instant) {
        conn.update(
            // A failed payment stays failed until its invoice is paid (S12): SmsPayments.paid clears it, not a new card.
            "INSERT INTO sms_settings (business_id, enabled, cap_cents, payment_method_id, card_brand, card_last4, updated_at) " +
                "VALUES (?, true, ?, ?, ?, ?, ?) ON CONFLICT (business_id) DO UPDATE SET enabled = true, " +
                "cap_cents = excluded.cap_cents, payment_method_id = excluded.payment_method_id, card_brand = excluded.card_brand, " +
                "card_last4 = excluded.card_last4, updated_at = excluded.updated_at",
            businessId, capCents, paymentMethodId, brand, last4, at,
        )
    }

    /** Changes whether texts are on and the cap. Only a business with a card on file has a row to change. */
    fun update(conn: Connection, businessId: UUID, enabled: Boolean, capCents: Int, at: Instant): Int = conn.update(
        "UPDATE sms_settings SET enabled = ?, cap_cents = ?, updated_at = ? WHERE business_id = ?",
        enabled, capCents, at, businessId,
    )

    fun markPaymentFailed(conn: Connection, businessId: UUID, at: Instant): Int = conn.update(
        "UPDATE sms_settings SET payment_failed_at = ?, updated_at = ? WHERE business_id = ? AND payment_failed_at IS NULL",
        at, at, businessId,
    )

    fun clearPaymentFailed(conn: Connection, businessId: UUID, at: Instant): Int = conn.update(
        "UPDATE sms_settings SET payment_failed_at = NULL, updated_at = ? WHERE business_id = ? AND payment_failed_at IS NOT NULL",
        at, businessId,
    )

    /**
     * Serialises sending for one business until the transaction ends, so that two reminders sent at once can't both pass
     * the cap check. An advisory lock, so that the business's row stays free while Twilio is asked.
     */
    fun lockSending(conn: Connection, businessId: UUID) {
        conn.queryOne("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))", "sms:$businessId") { }
    }

    /** Texts that Twilio accepted in [[from], [to]): the only ones charged for (S9). */
    fun acceptedBetween(conn: Connection, businessId: UUID, from: Instant, to: Instant): Long = conn.count(
        "SELECT count(*) FROM sms_messages WHERE business_id = ? AND status = 'accepted' AND created_at >= ? AND created_at < ?",
        businessId, from, to,
    )

    /** Whether a text already went to Twilio for [dedupeKey] (a reminder's job may run twice). */
    fun sent(conn: Connection, dedupeKey: String): Boolean = conn.count(
        "SELECT count(*) FROM sms_messages WHERE dedupe_key = ?", dedupeKey,
    ) > 0

    @Suppress("LongParameterList") // One column each.
    fun record(
        conn: Connection,
        businessId: UUID,
        bookingId: UUID?,
        dedupeKey: String,
        accepted: Boolean,
        providerRef: String?,
        at: Instant,
    ) {
        conn.update(
            "INSERT INTO sms_messages (id, business_id, booking_id, dedupe_key, status, provider_ref, cents, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (dedupe_key) DO NOTHING",
            UUID.randomUUID(), businessId, bookingId, dedupeKey, if (accepted) "accepted" else "rejected", providerRef,
            if (accepted) SmsPricing.CENTS else 0, at,
        )
    }

    /** Records the cap email at [level] percent for [month]; false when it was sent already (S11: one of each). */
    fun claimCapNotice(conn: Connection, businessId: UUID, month: YearMonth, level: Int, at: Instant): Boolean = conn.update(
        "INSERT INTO sms_cap_notices (business_id, month, level, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
        businessId, month.atDay(1), level, at,
    ) > 0
}

/** What texts cost (S3, S7). */
object SmsPricing {
    /** Each text costs the business 9 cents (S7). */
    const val CENTS = 9

    /** The monthly cap when the owner switches texts on: EUR 20, about 220 texts (S3). */
    const val DEFAULT_CAP_CENTS = 2000

    /** The lowest cap that an owner may set: enough for one text. */
    const val MIN_CAP_CENTS = 100

    /** The highest cap that an owner may set: EUR 1,000. */
    const val MAX_CAP_CENTS = 100_000

    /** Whether one more text fits under [capCents] when [sent] texts went out this month (S10). */
    fun fits(sent: Long, capCents: Int): Boolean = (sent + 1) * CENTS <= capCents
}
