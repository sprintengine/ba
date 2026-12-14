package ie.bookanything.sms

import java.time.Instant
import java.time.ZoneId
import java.util.Locale
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** A reminder text is one GSM-7 segment of at most 160 characters, whatever the names are (docs/specs/sms.md S5). */
class SmsTextTest {
    private val start = Instant.parse("2026-10-06T08:00:00Z")
    private val dublin = ZoneId.of("Europe/Dublin")
    private val url = "bookanything.ie/m/abcdEFGH23"

    private fun reminder(service: String, business: String) =
        SmsText.reminder(business, service, start, dublin, Locale.ENGLISH, "BA-7K2M9Q", url)

    @Test
    fun `S5 a short reminder keeps every name whole and the short link`() {
        assertEquals(
            "Reminder: Consult at Sunny Salon, Tue 6 Oct 09:00. Ref BA-7K2M9Q. Manage: $url",
            reminder("Consult", "Sunny Salon"),
        )
    }

    @Test
    fun `S5 the longest names are shortened to fit one segment`() {
        val text =
            reminder("Full colour, cut, blow-dry and deep conditioning treatment".repeat(3), "The Very Long Business Name ".repeat(5))
        val length = assertNotNull(SmsText.length(text), text)
        assertTrue(length <= SmsText.MAX, "$length: $text")
        assertTrue(text.endsWith("Ref BA-7K2M9Q. Manage: $url"), text)
        assertTrue(text.contains("..."), text)
    }

    @Test
    fun `S5 every fada letter and smart punctuation become plain GSM characters`() {
        val text = reminder("Áine’s “blow-dry” — éíóú", "Siopa Gruaige Ó Súilleabháin ÁÉÍÓÚ")
        assertNotNull(SmsText.length(text), text)
        assertFalse(text.any { it in "áéíóúÁÉÍÓÚ’“”—" }, text)
        assertTrue(text.contains("Aine's \"blow-dry\" - eiou"), text)
        assertTrue(text.contains("Siopa Gruaige O Suilleabhain AEIOU"), text)
    }

    @Test
    fun `S5 characters outside GSM-7 are dropped and the extension set counts twice`() {
        assertEquals("Spa day", SmsText.plain("Spa 💆 day"))
        assertEquals(2, SmsText.length("€"))
        assertNull(SmsText.length("💆"))
        val text = reminder("Massage 💆 €50 [deluxe]", "Zen 禅 Spa")
        val length = assertNotNull(SmsText.length(text), text)
        assertTrue(length <= SmsText.MAX)
    }

    @Test
    fun `S7 S10 a text costs 9 cents and the cap allows only whole texts`() {
        assertEquals(9, SmsPricing.CENTS)
        assertTrue(SmsPricing.fits(10, 99))
        assertFalse(SmsPricing.fits(11, 99))
        assertTrue(SmsPricing.fits(0, SmsPricing.MIN_CAP_CENTS))
    }
}
