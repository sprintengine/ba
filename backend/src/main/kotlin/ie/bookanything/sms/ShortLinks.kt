package ie.bookanything.sms

import ie.bookanything.auth.TokenService
import ie.bookanything.db.queryOne
import ie.bookanything.db.update
import ie.bookanything.db.uuid
import java.security.SecureRandom
import java.sql.Connection
import java.time.Instant
import java.util.UUID

/**
 * Short links to a booking's manage page, for texts (docs/specs/sms.md S5): `bookanything.ie/m/<code>` instead of the
 * full signed address, which alone is longer than a text. The code is a random secret, like the signed token that it
 * stands for. Only its hash is stored, and opening it mints a fresh manage link for the booking.
 */
object ShortLinks {
    /** The path on the website. */
    const val PATH = "/m/"

    /** Twelve characters of 57: about 70 bits, which nobody can guess behind the public endpoint's rate limit. */
    const val LENGTH = 12
    private const val ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    private val random = SecureRandom()

    /** A new short link code for the booking. Each text gets its own, since a stored hash can't be read back. */
    fun create(conn: Connection, businessId: UUID, bookingId: UUID, at: Instant): String {
        val code = (1..LENGTH).map { ALPHABET[random.nextInt(ALPHABET.length)] }.joinToString("")
        conn.update(
            "INSERT INTO short_links (code_hash, business_id, booking_id, created_at) VALUES (?, ?, ?, ?)",
            TokenService.hash(code), businessId, bookingId, at,
        )
        return code
    }

    /** The booking that [code] points at, or null for a code that doesn't exist. */
    fun booking(conn: Connection, code: String): UUID? {
        if (code.length != LENGTH || code.any { it !in ALPHABET }) return null
        return conn.queryOne("SELECT booking_id FROM short_links WHERE code_hash = ?", TokenService.hash(code)) { it.uuid("booking_id") }
    }
}
