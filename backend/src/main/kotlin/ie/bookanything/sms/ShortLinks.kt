package ie.bookanything.sms

import ie.bookanything.db.queryOne
import ie.bookanything.db.str
import ie.bookanything.db.update
import ie.bookanything.db.uuid
import java.security.SecureRandom
import java.sql.Connection
import java.time.Instant
import java.util.UUID

/**
 * Short links to a booking's manage page, for texts (docs/specs/sms.md S5): `bookanything.ie/m/<code>` instead of the
 * full signed address, which alone is longer than a text. The code is a random secret, like the signed token that it
 * stands for, and the website swaps it for a fresh manage link when it is opened.
 */
object ShortLinks {
    /** The path on the website. */
    const val PATH = "/m/"

    /** Ten characters of 62: about 60 bits, which nobody can guess behind the public endpoint's rate limit. */
    const val LENGTH = 10
    private const val ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ0123456789"
    private val random = SecureRandom()

    /** The booking's short link code: the same one each time it is asked for, so a resent text has the same link. */
    fun codeFor(conn: Connection, businessId: UUID, bookingId: UUID, at: Instant): String {
        existing(conn, bookingId)?.let { return it }
        val code = (1..LENGTH).map { ALPHABET[random.nextInt(ALPHABET.length)] }.joinToString("")
        conn.update(
            "INSERT INTO short_links (code, business_id, booking_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (booking_id) DO NOTHING",
            code, businessId, bookingId, at,
        )
        return existing(conn, bookingId) ?: code
    }

    private fun existing(conn: Connection, bookingId: UUID): String? =
        conn.queryOne("SELECT code FROM short_links WHERE booking_id = ?", bookingId) { it.str("code") }

    /** The booking that [code] points at, or null for a code that doesn't exist. */
    fun booking(conn: Connection, code: String): UUID? {
        if (code.length != LENGTH || code.any { it !in ALPHABET }) return null
        return conn.queryOne("SELECT booking_id FROM short_links WHERE code = ?", code) { it.uuid("booking_id") }
    }
}
