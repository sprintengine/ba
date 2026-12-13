package ie.bookanything.business

import ie.bookanything.jobs.JobWorker
import ie.bookanything.payments.ExtraBookings
import ie.bookanything.support.Clinic
import ie.bookanything.support.Fixtures
import ie.bookanything.support.Money
import ie.bookanything.support.Roles
import ie.bookanything.support.TestEnv
import ie.bookanything.support.TestUser
import ie.bookanything.support.assertError
import ie.bookanything.support.assertStatus
import ie.bookanything.support.createBusiness
import ie.bookanything.support.i
import ie.bookanything.support.jsonOf
import ie.bookanything.support.o
import ie.bookanything.support.obj
import ie.bookanything.support.parse
import ie.bookanything.support.race
import ie.bookanything.support.s
import ie.bookanything.support.sOrNull
import ie.bookanything.support.testBusiness
import ie.bookanything.support.unique
import ie.bookanything.support.withApp
import io.ktor.http.HttpStatusCode
import kotlinx.serialization.json.JsonObject
import java.time.Instant
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * The plans' monthly booking limits (docs/specs/pricing.md P2, P5 to P10), under simultaneous requests too: bookings
 * racing for a Free business's last places, a retried booking racing its own first request for the last one, bookings
 * racing past a paid plan's limit, and invitations, which no plan limits. Each request alone was checked; at once,
 * every one of them counted the same free place. Wednesday 7 October 2026, everyone works 09:00-17:00 Dublin time.
 */
class PlanLimitRaceTest {
    private val wed = "2026-10-07"
    private fun at(time: String) = "${wed}T$time:00+01:00"

    private val studio = testBusiness("Limit Studio") {
        val pat = person("Pat")
        val sam = person("Sam")
        val lee = person("Lee")
        service("Session", 30) { needs("Therapist", pat, sam, lee); every(30) }
    }

    /** [count] more bookings this month like [booking] (cancelled ones count towards the limit too). */
    private fun copies(booking: JsonObject, count: Int) = Fixtures.sql(
        """
        INSERT INTO bookings (business_id, reference, customer_id, service_id, start_at, end_at, status, currency, created_at)
        SELECT b.business_id, 'BA-R' || lpad(g::text, 5, '0'), b.customer_id, b.service_id, b.start_at, b.end_at,
               'cancelled', 'EUR', b.created_at
        FROM bookings b, generate_series(1, ?) g WHERE b.id = ?
        """.trimIndent(),
        count, UUID.fromString(Money.bookingId(booking)),
    )

    private fun setPlan(shop: Clinic, plan: String, customer: String? = null) = Fixtures.sql(
        "UPDATE businesses SET plan = ?::business_plan, plan_status = 'active', stripe_customer_id = ? WHERE id = ?",
        plan, customer, UUID.fromString(shop.id),
    )

    private fun extraBookings(shop: Clinic): List<String> =
        Fixtures.sqlAll("SELECT booking_id::text FROM extra_bookings WHERE business_id = ? ORDER BY created_at", UUID.fromString(shop.id))

    private fun planLimitNotices(shop: Clinic): List<String> = Fixtures.sqlAll(
        "SELECT title || ' | ' || body || ' | ' || link FROM notifications WHERE business_id = ? AND kind = 'plan_limit'",
        UUID.fromString(shop.id),
    )

    @Test
    fun `P5 P6 bookings racing for a Free business's last places in the month - only as many as are left get one`() = withApp { api ->
        val shop = api.createBusiness(studio)
        copies(Money.book(api, shop, "Session", at("09:00")), 96) // 97 taken, 3 places left
        // Six customers at six different times: they queue only for the shared therapists, after counting.
        val times = listOf("10:00", "10:30", "11:00", "11:30", "12:00", "12:30")
        val outcomes = race(times.size) { n -> api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at(times[n]))) }
        assertEquals(3, outcomes.count { it.status == HttpStatusCode.Created }, outcomes.toString())
        val refused = outcomes.filter { it.status != HttpStatusCode.Created }
        assertTrue(refused.all { it.errorCode == "PLAN_LIMIT_REACHED" }, outcomes.toString())
        val usage = api.get("${shop.base}/billing", shop.owner.token).obj()["usage"]!!
        assertEquals(100, usage.i("bookingsThisMonth"))
        assertEquals(0, usage.i("extraBookings"))
        assertError(
            HttpStatusCode.Conflict, "PLAN_LIMIT_REACHED",
            api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at("15:00"))),
        )
        assertEquals(emptyList(), extraBookings(shop))
    }

    @Test
    fun `P6 a booking retried while its first request takes the month's last place gets that booking`() = withApp { api ->
        val shop = api.createBusiness(studio)
        copies(Money.book(api, shop, "Session", at("09:00")), 98) // 99 taken, 1 place left
        val key = unique("last-place")
        val body = Money.bookingBody(shop, "Session", at("10:00"))
        val outcomes = race(4) { api.post("${shop.public}/bookings", body, headers = mapOf("Idempotency-Key" to key)) }
        assertEquals(1, outcomes.count { it.status == HttpStatusCode.Created }, outcomes.toString())
        assertEquals(3, outcomes.count { it.status == HttpStatusCode.OK }, outcomes.toString())
        val ids = outcomes.map { parse(it.body).o["booking"]!!.s("id") }.toSet()
        assertEquals(1, ids.size, outcomes.toString())
        assertEquals(100, api.get("${shop.base}/billing", shop.owner.token).obj()["usage"]!!.i("bookingsThisMonth"))
    }

    @Test
    fun `P6 the owner of a Free business is emailed once that it reached 100 bookings, with a link to upgrade`() {
        val env = TestEnv()
        withApp(env) { api ->
            val shop = api.createBusiness(studio)
            copies(Money.book(api, shop, "Session", at("09:00")), 98) // 99 taken
            assertEquals(emptyList(), planLimitNotices(shop))
            assertStatus(HttpStatusCode.Created, api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at("10:00"))))
            assertError(
                HttpStatusCode.Conflict, "PLAN_LIMIT_REACHED",
                api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at("10:30"))),
            )
            val notice = planLimitNotices(shop).single()
            assertTrue(notice.startsWith("You've reached 100 bookings this month"), notice)
            assertTrue("paused until 1 November" in notice && "Upgrade to Growing for 1,000 bookings a month" in notice, notice)
            assertTrue(notice.endsWith("/dashboard/${shop.slug}/settings/billing"), notice)
            // Emailed once its short delay is over (it waits in case the owner reads it in the app first).
            Fixtures.sql(
                "UPDATE jobs SET run_at = now() WHERE kind = 'inbox-email' AND payload->>'notificationId' IN " +
                    "(SELECT id::text FROM notifications WHERE business_id = ? AND kind = 'plan_limit')",
                UUID.fromString(shop.id),
            )
            JobWorker(env.ctx).drain()
            val emails = env.email.sent.filter { it.to == shop.owner.email && "100 bookings" in it.subject }
            assertEquals(1, emails.size, env.email.sent.map { it.subject }.toString())
        }
    }

    @Test
    fun `P2 a Free business invites as many people as it likes, at once, and they all join`() = withApp { api ->
        val shop = api.createBusiness(studio)
        Roles.member(api, shop, "staff")
        val invited = List(4) { TestUser.create("joiner", "New Joiner") }
        val outcomes = race(invited.size) { n ->
            api.post("${shop.base}/team/invitations", jsonOf("email" to invited[n].email, "role" to "staff"), shop.owner.token)
        }
        assertEquals(invited.size, outcomes.count { it.status == HttpStatusCode.Created }, outcomes.toString())
        race(invited.size) { n -> api.get("/v1/me", invited[n].token) }
        val active = Fixtures.sqlOne(
            "SELECT count(*) FROM business_members WHERE business_id = ? AND status = 'active'", UUID.fromString(shop.id),
        ) { it.getInt(1) }
        assertEquals(6, active)
        assertEquals("free", api.get("${shop.base}/billing", shop.owner.token).obj().s("plan"))
    }

    @Test
    fun `P7 P8 P9 bookings racing past a Growing business's limit are all taken, and each extra one is recorded once`() =
        withApp { api ->
            val shop = api.createBusiness(studio)
            setPlan(shop, "pro")
            copies(Money.book(api, shop, "Session", at("09:00")), 996) // 997 taken, 3 left in the plan
            val times = listOf("10:00", "10:30", "11:00", "11:30", "12:00", "12:30")
            val outcomes = race(times.size) { n -> api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at(times[n]))) }
            assertTrue(outcomes.all { it.status == HttpStatusCode.Created }, outcomes.toString())
            // Bookings 1,001 to 1,003 are extra, whichever request made them.
            val made = outcomes.map { parse(it.body).o["booking"]!!.s("id") }.toSet()
            val extra = extraBookings(shop)
            assertEquals(3, extra.size, extra.toString())
            assertTrue(made.containsAll(extra), extra.toString())
            val usage = api.get("${shop.base}/billing", shop.owner.token).obj()["usage"]!!
            assertEquals(listOf(1003, 1000, 3, 200), listOf("bookingsThisMonth", "limit", "extraBookings", "extraCents").map(usage::i))
            assertEquals(null, usage.sOrNull("betterPlan"))
            // The owner was told once, when the 1,000th booking came in.
            val notice = planLimitNotices(shop).single()
            assertTrue(notice.startsWith("You've reached 1,000 bookings this month"), notice)
            assertTrue("Extra bookings this month cost EUR 2 for each 100, added to your next invoice." in notice, notice)
        }

    @Test
    fun `P10 each extra booking is reported to the meter once, as one unit for the business's Stripe customer`() {
        val reported = CopyOnWriteArrayList<String>()
        val env = TestEnv(extraBookingsReporter = { customer, units, identifier, _ -> reported += "$customer $units $identifier" })
        withApp(env) { api ->
            val shop = api.createBusiness(studio)
            val customer = "cus_${unique("extra")}"
            setPlan(shop, "pro", customer)
            copies(Money.book(api, shop, "Session", at("09:00")), 999) // 1,000 taken
            for (time in listOf("10:00", "10:30")) {
                assertStatus(HttpStatusCode.Created, api.post("${shop.public}/bookings", Money.bookingBody(shop, "Session", at(time))))
            }
            val extra = extraBookings(shop)
            assertEquals(2, extra.size)
            repeat(2) { JobWorker(env.ctx).drain() }
            val mine = reported.filter { it.startsWith(customer) }
            assertEquals(extra.map { "$customer 1 extra-booking-$it" }.sorted(), mine.sorted())
            val unreported = Fixtures.sqlAll(
                "SELECT booking_id::text FROM extra_bookings WHERE business_id = ? AND reported_at IS NULL", UUID.fromString(shop.id),
            )
            assertEquals(emptyList(), unreported)
        }
    }

    @Test
    fun `P5 P9 an extra booking whose hold lapses unpaid is not billed, and the next booking is billed in its place`() {
        val reported = CopyOnWriteArrayList<String>()
        val env = TestEnv(extraBookingsReporter = { _, _, identifier, _ -> reported += identifier })
        withApp(env) { api ->
            val clinic = Fixtures.clinic(api)
            setPlan(clinic, "pro", "cus_${unique("lapse")}")
            copies(api.post("${clinic.public}/bookings", Fixtures.bookingBody(clinic, "Consult", at("09:00"))).obj(), 999) // 1,000 taken
            val held = api.post("${clinic.public}/bookings", Fixtures.bookingBody(clinic, "Paid consult", at("12:00"))).obj()
            assertEquals("held", held["booking"]!!.s("status"))
            val heldId = held["booking"]!!.s("id")
            assertEquals(listOf(heldId), extraBookings(clinic))
            // Its report waits until the hold has settled.
            val runAt = Fixtures.sqlAll(
                "SELECT extract(epoch FROM run_at)::bigint::text FROM jobs WHERE kind = 'extra_booking_report' AND payload->>'bookingId' = ?::text",
                heldId,
            ).single().toLong()
            val holdExpires = Instant.parse(held["booking"]!!.s("holdExpiresAt"))
            assertEquals(holdExpires.plus(ExtraBookings.SETTLE).epochSecond, runAt)

            env.clock.advanceMinutes(16)
            env.ctx.db.txBlocking { env.ctx.booking.lifecycle.expireHolds(it, env.ctx.now()) }
            Fixtures.sql("UPDATE jobs SET run_at = now() WHERE kind = 'extra_booking_report' AND payload->>'bookingId' = ?::text", heldId)
            JobWorker(env.ctx).drain()
            assertEquals(emptyList(), extraBookings(clinic))
            assertTrue(reported.none { heldId in it }, reported.toString())

            val next = api.post("${clinic.public}/bookings", Fixtures.bookingBody(clinic, "Consult", at("14:00"))).obj()
            val nextId = next["booking"]!!.s("id")
            assertEquals(listOf(nextId), extraBookings(clinic))
            JobWorker(env.ctx).drain()
            assertTrue("extra-booking-$nextId" in reported, reported.toString())
        }
    }
}
