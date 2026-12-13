package ie.bookanything.payments

import ie.bookanything.business.Plan
import ie.bookanything.business.limitPlan
import ie.bookanything.support.Fixtures
import ie.bookanything.support.SiteFixtures
import ie.bookanything.support.StripeTest
import ie.bookanything.support.StripeWorld
import ie.bookanything.support.assertStatus
import ie.bookanything.support.b
import ie.bookanything.support.jsonOf
import ie.bookanything.support.obj
import ie.bookanything.support.withApp
import io.ktor.http.HttpStatusCode
import java.time.Instant
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/**
 * The plans and what they cost (docs/specs/pricing.md): their names, limits and prices, the price of extra bookings,
 * the hint to move up a plan, the limit after a downgrade, and what a plan checkout asks Stripe for.
 */
class PlansAndPricingTest {
    @Test
    fun `P1 P4 the plans are Free, Growing and Busy, and they are still stored as free, pro and business`() {
        assertEquals(
            listOf("free Free 0 100", "pro Growing 1900 1000", "business Busy 9900 10000"),
            Plan.entries.map { "${it.wire} ${it.displayName} ${it.monthlyPriceCents} ${it.monthlyBookingLimit}" },
        )
        assertEquals(listOf(true, false, false), Plan.entries.map { it.refusesPastLimit })
        assertEquals(
            listOf("Free", "Growing", "Busy"),
            PLAN_PRICES.map { it.name },
        )
        assertEquals(listOf(0, 1900, 9900), PLAN_PRICES.map { it.amountCents })
    }

    @Test
    fun `P9 extra bookings cost EUR 2 for each 100, rounded up to the next 100`() {
        // A Growing business with 1,200 bookings pays EUR 4 more, and with 1,001 bookings EUR 2 more.
        assertEquals(400, ExtraBookings.cents(ExtraBookings.count(1_200, Plan.PRO.monthlyBookingLimit)))
        assertEquals(200, ExtraBookings.cents(ExtraBookings.count(1_001, Plan.PRO.monthlyBookingLimit)))
        assertEquals(0, ExtraBookings.cents(ExtraBookings.count(1_000, Plan.PRO.monthlyBookingLimit)))
        assertEquals(0, ExtraBookings.count(900, Plan.PRO.monthlyBookingLimit))
        assertEquals(listOf(200L, 200L, 400L), listOf(1L, 100L, 101L).map(ExtraBookings::cents))
    }

    @Test
    fun `P11 the notice names Busy once Growing and its extra bookings cost as much`() {
        // Growing with 5,000 bookings pays EUR 19 and EUR 80, which is what Busy costs.
        assertEquals(Plan.BUSINESS, ExtraBookings.betterPlan(Plan.PRO, 5_000))
        // With 4,900 it pays EUR 97: staying is cheaper.
        assertNull(ExtraBookings.betterPlan(Plan.PRO, 4_900))
        assertNull(ExtraBookings.betterPlan(Plan.BUSINESS, 1_000_000))
        assertNull(ExtraBookings.betterPlan(Plan.FREE, 500))
    }

    @Test
    fun `P13 the plan that a business moved down from sets its limit until the month ends, in the business's time zone`() {
        val tokyo = SiteFixtures.business().copy(zone = ZoneId.of("Asia/Tokyo"))
        // Moved from Busy to Growing at 10:00 on 31 October in Tokyo.
        val moved = tokyo.copy(
            plan = Plan.PRO, planDowngradedFrom = Plan.BUSINESS, planDowngradedAt = Instant.parse("2026-10-31T01:00:00Z"),
        )
        assertEquals(Plan.BUSINESS, moved.limitPlan(Instant.parse("2026-10-31T14:59:00Z")))
        // Midnight in Tokyo is 15:00 UTC: November there, so Growing's limit.
        assertEquals(Plan.PRO, moved.limitPlan(Instant.parse("2026-10-31T15:00:00Z")))
        // Moving up again in the same month: the higher of the two holds.
        assertEquals(Plan.BUSINESS, moved.copy(plan = Plan.BUSINESS).limitPlan(Instant.parse("2026-10-31T14:00:00Z")))
        assertEquals(Plan.FREE, tokyo.limitPlan(Instant.parse("2026-10-31T14:00:00Z")))
    }

    @Test
    fun `P10 P17 a plan checkout is the plan alone, with the beta coupon instead of promotion codes`() {
        val s = StripeWorld(config = StripeTest.config.copy(betaCoupon = "beta_half_test"))
        withApp(s.env) { api ->
            val clinic = Fixtures.clinic(api)
            val checkout = api.post(
                "${clinic.base}/billing/checkout", jsonOf("plan" to "pro", "returnUrl" to "http://localhost:3000/x"), clinic.owner.token,
            )
            assertStatus(HttpStatusCode.OK, checkout)
            val params = s.gateway.sessions.last().params
            assertEquals(listOf("price_pro_test 1"), params.lineItems.map { "${it.price} ${it.quantity}" })
            assertEquals(listOf("beta_half_test"), params.discounts.map { it.coupon })
            assertNull(params.allowPromotionCodes)
        }
    }

    @Test
    fun `P17 without the beta a plan checkout takes promotion codes`() {
        val s = StripeWorld()
        withApp(s.env) { api ->
            val clinic = Fixtures.clinic(api)
            val body = jsonOf("plan" to "business", "returnUrl" to "http://localhost:3000/x")
            assertStatus(HttpStatusCode.OK, api.post("${clinic.base}/billing/checkout", body, clinic.owner.token))
            val params = s.gateway.sessions.last().params
            assertEquals(listOf("price_business_test"), params.lineItems.map { it.price })
            assertNull(params.discounts)
            assertEquals(true, params.allowPromotionCodes)
        }
    }

    @Test
    fun `P18 W15 the billing page and the website offer the beta only while the beta coupon is set`() {
        for ((config, offered) in listOf(StripeTest.config to false, StripeTest.config.copy(betaCoupon = "beta_half_test") to true)) {
            val s = StripeWorld(config = config)
            withApp(s.env) { api ->
                val clinic = Fixtures.clinic(api)
                assertEquals(offered, api.get("${clinic.base}/billing", clinic.owner.token).obj().b("betaOffer"))
                // The website's pill and offer read the same setting, without signing in (W13 to W15).
                assertEquals(offered, api.get("/v1/public/beta").obj().b("beta"))
            }
        }
    }
}
