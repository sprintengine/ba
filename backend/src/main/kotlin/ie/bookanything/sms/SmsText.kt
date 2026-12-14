package ie.bookanything.sms

import java.text.Normalizer
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * The reminder text (docs/specs/sms.md S5). Every reminder fits in one text: 160 characters or fewer, using only the
 * standard text alphabet (GSM 03.38). One character outside it makes the whole text use another alphabet, which fits only
 * 70 characters, so letters with a fada (and every other accent) become plain letters, and anything else outside the
 * alphabet is dropped. The manage link is a short link, and a long business or service name is shortened to fit.
 */
object SmsText {
    /** The most that one text holds in the standard alphabet. */
    const val MAX = 160

    /** The standard alphabet's basic set, without the escape character. */
    private const val BASIC =
        "@£\$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§" +
            "¿abcdefghijklmnopqrstuvwxyzäöñüà"

    /** The extension set: each of these takes two characters of the 160. */
    private const val EXTENSION = "^{}\\[~]|€"

    /** How many of the 160 characters [text] takes, or null when it has a character outside the standard alphabet. */
    fun length(text: String): Int? = text.sumOf { c ->
        when (c) {
            in BASIC -> 1
            in EXTENSION -> 2
            else -> return null
        }.toInt()
    }

    /** [text] in the standard alphabet: accents removed (S5), other characters outside it dropped, spaces tidied. */
    fun plain(text: String): String {
        val stripped = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
        val mapped = stripped.map { c ->
            when (c) {
                '‘', '’', '´', '`' -> '\''
                '“', '”' -> '"'
                '–', '—' -> '-'
                '\n', '\r', '\t' -> ' '
                else -> c
            }
        }.filter { it in BASIC || it in EXTENSION }.joinToString("")
        return mapped.replace(Regex(" {2,}"), " ").trim()
    }

    /**
     * The reminder for a booking of [service] at [business] at [start], with the booking's [reference] and the short
     * [manageUrl] (without the scheme). The date and time are written short ("Wed 17 Sep 15:30") in [locale].
     */
    fun reminder(
        business: String,
        service: String,
        start: Instant,
        zone: ZoneId,
        locale: Locale,
        reference: String,
        manageUrl: String,
    ): String {
        val time = plain(DateTimeFormatter.ofPattern("EEE d MMM HH:mm", locale).format(start.atZone(zone)))
        val tail = ", $time. Ref ${plain(reference)}. Manage: $manageUrl"
        val head = "Reminder: "
        val names = MAX - (length(head) ?: 0) - (length(tail) ?: 0) - SEPARATOR.length
        val (s, b) = fit(plain(service), plain(business), names)
        return "$head$s$SEPARATOR$b$tail"
    }

    private const val SEPARATOR = " at "

    /**
     * Shortens [service] and [business] so that together they take at most [room] characters. The longer one gives way
     * first, so that a short name is never cut because the other is long.
     */
    internal fun fit(service: String, business: String, room: Int): Pair<String, String> {
        if (lengthOf(service) + lengthOf(business) <= room) return service to business
        val half = room / 2
        return when {
            lengthOf(business) <= half -> cut(service, room - lengthOf(business)) to business
            lengthOf(service) <= half -> service to cut(business, room - lengthOf(service))
            else -> cut(service, half) to cut(business, room - half)
        }
    }

    private fun lengthOf(text: String) = length(text) ?: text.length

    /** [text] cut to at most [max] characters, ending in "..." when it was cut. */
    private fun cut(text: String, max: Int): String {
        if (lengthOf(text) <= max) return text
        var kept = text
        while (kept.isNotEmpty() && lengthOf(kept) + ELLIPSIS.length > max) kept = kept.dropLast(1)
        return kept.trimEnd() + ELLIPSIS
    }

    private const val ELLIPSIS = "..."
}
