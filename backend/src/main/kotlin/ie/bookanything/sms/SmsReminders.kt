package ie.bookanything.sms

import ie.bookanything.booking.BookingRow
import ie.bookanything.business.BusinessRow
import ie.bookanything.config.AppUrls
import ie.bookanything.notifications.NotificationKind
import ie.bookanything.notifications.Notify
import ie.bookanything.notifications.SmsMessage
import ie.bookanything.notifications.SmsSender
import org.slf4j.LoggerFactory
import java.sql.Connection
import java.time.Clock
import java.time.Instant
import java.time.YearMonth
import java.util.Locale

/**
 * Sends the text that goes with a booking's email reminder (docs/specs/sms.md S4), but only when the owner switched
 * texts on with a card (S1, S13), no payment for texts has failed (S12) and this month's texts are under the cap (S10).
 * Each text that Twilio accepts is recorded, and those records are what is billed (S9) and what the cap counts.
 */
class SmsReminders(private val sms: SmsSender, private val urls: AppUrls, private val clock: Clock) {
    private val log = LoggerFactory.getLogger(SmsReminders::class.java)

    /** Runs in the reminder job's transaction, after the email reminders went out. Best effort: it never fails the job. */
    fun send(conn: Connection, business: BusinessRow, booking: BookingRow, phone: String) {
        if (!sms.enabled) return
        val settings = SmsRepository.settings(conn, business.id)
        if (!settings.enabled || settings.paymentMethodId == null) return
        // A payment for texts failed: on Free their own invoice, on a paid plan the plan's invoice that carries them (S12).
        if (settings.paymentFailedAt != null || business.planStatus == PAST_DUE) return
        SmsRepository.lockSending(conn, business.id)
        // The job may run again after a text went out (a retry): never send the same reminder twice.
        val key = "reminder:${booking.id}:${booking.start.epochSecond}"
        if (SmsRepository.sent(conn, key)) return
        val now = clock.instant()
        val month = YearMonth.from(now.atZone(business.zone))
        val sent = SmsRepository.acceptedBetween(conn, business.id, start(month, business), start(month.plusMonths(1), business))
        if (!SmsPricing.fits(sent, settings.capCents)) return
        val code = ShortLinks.codeFor(conn, business.id, booking.id, now)
        val body = SmsText.reminder(
            business.name, booking.serviceName, booking.start, business.zone, Locale.forLanguageTag(business.locale),
            booking.reference, urls.shortLink(code),
        )
        val result = try {
            sms.send(SmsMessage(phone, body))
        } catch (@Suppress("TooGenericExceptionCaught") e: Exception) { // Best effort: the email reminder already went out.
            log.warn("reminder text failed booking={}: {}", booking.id, e.message)
            return
        }
        // Only a text that Twilio accepted is charged for (S9).
        val accepted = result.status == SENT
        SmsRepository.record(conn, business.id, booking.id, key, accepted, result.providerRef, now)
        log.info("reminder text booking={} status={}", booking.id, result.status)
        if (accepted) capNotices(conn, business, month, sent + 1, settings.capCents, now)
    }

    /** One email at 80% of the cap and one when it is reached, each once a month (S11). */
    private fun capNotices(conn: Connection, business: BusinessRow, month: YearMonth, sent: Long, capCents: Int, now: Instant) {
        val reached = !SmsPricing.fits(sent, capCents)
        val warned = sent * SmsPricing.CENTS * PERCENT >= capCents.toLong() * WARN_AT
        if (reached) {
            // A cap so small that one text crosses both marks gets only the second email.
            SmsRepository.claimCapNotice(conn, business.id, month, WARN_AT, now)
            if (SmsRepository.claimCapNotice(conn, business.id, month, PERCENT, now)) {
                Notify.business(conn, NotificationKind.SMS_CAP_REACHED, business.id, capExtra(sent, capCents))
            }
        } else if (warned && SmsRepository.claimCapNotice(conn, business.id, month, WARN_AT, now)) {
            Notify.business(conn, NotificationKind.SMS_CAP_WARNING, business.id, capExtra(sent, capCents))
        }
    }

    private fun capExtra(sent: Long, capCents: Int) = mapOf("texts" to sent.toString(), "capCents" to capCents.toString())

    private fun start(month: YearMonth, business: BusinessRow): Instant = month.atDay(1).atStartOfDay(business.zone).toInstant()

    private companion object {
        const val PAST_DUE = "past_due"
        const val SENT = "sent"
        const val WARN_AT = 80
        const val PERCENT = 100
    }
}
