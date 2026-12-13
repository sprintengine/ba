package ie.bookanything.mcp

import ie.bookanything.oauth.jsonObj
import ie.bookanything.support.Api
import ie.bookanything.support.Fixtures
import ie.bookanything.support.OAuthClientSim
import ie.bookanything.support.OAuthClientSim.Companion.data
import ie.bookanything.support.OAuthClientSim.Companion.isError
import ie.bookanything.support.OAuthClientSim.Companion.text
import ie.bookanything.support.TestConfig
import ie.bookanything.support.TestEnv
import ie.bookanything.support.TestUser
import ie.bookanything.support.a
import ie.bookanything.support.arr
import ie.bookanything.support.assertStatus
import ie.bookanything.support.createBusiness
import ie.bookanything.support.jsonOf
import ie.bookanything.support.o
import ie.bookanything.support.obj
import ie.bookanything.support.s
import ie.bookanything.support.withApp
import io.ktor.http.HttpStatusCode
import kotlinx.serialization.json.JsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * Setting up a business through an agent (docs/specs/agent-setup.md A1 to A6): a person with no business connects an
 * agent to the business MCP, and it creates the business with the sign-up form's own setup.
 */
class AgentSetupTest {
    private class Connected(val sim: OAuthClientSim, val token: String) {
        suspend fun call(tool: String, vararg args: Pair<String, Any?>): JsonObject = sim.call(token, tool, jsonObj(*args))

        suspend fun ok(tool: String, vararg args: Pair<String, Any?>): JsonObject {
            val res = call(tool, *args)
            assertFalse(isError(res), "$tool: ${text(res)}")
            return data(res)
        }

        suspend fun tools(): List<String> = sim.rpc(token, "tools/list")["tools"]!!.a.map { it.s("name") }
    }

    private suspend fun connect(api: Api, user: TestUser): Connected {
        val sim = OAuthClientSim.business(api).register("Claude")
        return Connected(sim, sim.connect(user).s("access_token"))
    }

    private val description = "A small hair salon in Galway. Cuts and colours, Tuesday to Saturday, two stylists."

    @Test
    fun `A1 A2 A3 - a person with no business connects, creates one, and the connection reaches every business they get`() =
        withApp { api ->
            val person = TestUser.create("newowner", "Nora New")
            val sim = OAuthClientSim.business(api).register("Claude")

            // A1: the consent page is shown, with no business listed, instead of being refused.
            val consent = sim.check(person, sim.authorizeParams())
            assertStatus(HttpStatusCode.OK, consent)
            val body = consent.obj()
            assertEquals("business", body.s("audience"))
            assertEquals(0, body["businesses"]!!.a.size)
            val agent = Connected(sim, sim.connect(person).s("access_token"))

            // With no business, the app can list (none) and create one, and nothing else.
            assertEquals(listOf("create_business", "list_my_businesses"), agent.tools().sorted())
            assertEquals(0, agent.ok("list_my_businesses")["businesses"]!!.a.size)

            val created = agent.ok("create_business", "name" to "Nora's Salon", "description" to description)
            val slug = created.s("business")
            assertEquals("http://localhost:3000/$slug", created.s("bookingPageUrl"))
            assertTrue(created.s("next").contains("confirm_action"))

            // A3: the same connection reaches it on the next call, as its owner, with the owner's tools.
            val mine = agent.ok("list_my_businesses")["businesses"]!!.a.single().o
            assertEquals(slug, mine.s("slug"))
            assertEquals("owner", mine.s("role"))
            assertTrue(agent.tools().containsAll(listOf("create_service", "update_policies", "start_payments_setup")))
            assertEquals(slug, agent.ok("get_booking_page").s("business"))

            // A business the person creates later, here through the sign-up form, is reached too.
            val other = api.createBusiness(Fixtures.clinicSetup(ie.bookanything.support.unique("later")), person)
            val slugs = agent.ok("list_my_businesses")["businesses"]!!.a.map { it.s("slug") }.toSet()
            assertEquals(setOf(slug, other.slug), slugs)

            // A connection made by someone who already had a business reaches the businesses they get later, as today.
            val member = Fixtures.clinic(api)
            val memberAgent = connect(api, member.owner)
            val later = memberAgent.ok("create_business", "name" to "Second Site", "description" to description).s("business")
            val reached = memberAgent.ok("list_my_businesses")["businesses"]!!.a.map { it.s("slug") }.toSet()
            assertEquals(setOf(member.slug, later), reached)
            assertStatus(HttpStatusCode.OK, api.get("/v1/businesses/$later", member.owner.token))
        }

    @Test
    fun `A4 A5 - create_business is the sign-up form's setup, on the Free plan, with the details it was given`() = withApp { api ->
        val person = TestUser.create("newowner", "Nora New")
        val agent = connect(api, person)
        val created = agent.ok(
            "create_business",
            "name" to "Nora's Salon", "description" to description, "country" to "GB", "timezone" to "Europe/London",
            "websiteUrl" to "https://salon.example", "phone" to "+44 20 7946 0000", "contactEmail" to "hello@salon.example",
            "address" to mapOf("line1" to "1 High Street", "city" to "London", "postcode" to "N1 1AA"),
        )
        val slug = created.s("business")
        val business = api.get("/v1/businesses/$slug", person.token).obj()
        assertEquals("Nora's Salon", business.s("name"))
        assertEquals("Europe/London", business.s("timezone"))
        assertEquals("GBP", business.s("currency"))
        assertEquals("GB", business.s("country"))
        assertEquals("free", business.s("plan"))
        assertEquals("owner", business.s("myRole"))
        assertEquals("hello@salon.example", business.s("contactEmail"))
        assertEquals("https://salon.example", business.s("websiteUrl"))
        assertEquals("1 High Street", business["address"]!!.o.s("line1"))

        // The same draft as the sign-up form's: what the form would have offered for this description.
        val draft = api.post("/v1/ai/business-draft", jsonOf("description" to description), person.token).obj()
        val services = api.get("/v1/businesses/${business.s("id")}/services", person.token).arr().map { it.s("name") }
        assertEquals(draft["services"]!!.a.map { it.s("name") }.sorted(), services.sorted())
        assertEquals(created["services"]!!.a.map { it.s("name") }.sorted(), services.sorted())
        val resources = api.get("/v1/businesses/${business.s("id")}/resources", person.token).arr().map { it.s("name") }
        assertEquals(draft["resources"]!!.a.map { it.s("name") }.sorted(), resources.sorted())

        // Audited as the agent, through this app.
        val actor = Fixtures.sqlOne(
            "SELECT actor_type::text || ' ' || (summary->>'via') FROM audit_events WHERE action = 'business.created' AND business_id = ?::uuid",
            business.s("id"),
        ) { it.getString(1) }
        assertEquals("ai oauth:${agent.sim.clientId}", actor)
    }

    @Test
    fun `A6 - create_business checks its values like the form, needs write access, and allows 3 a day`() =
        withApp(TestEnv(config = TestConfig.config(rateLimits = true))) { api ->
            val person = TestUser.create("newowner", "Nora New")
            val agent = connect(api, person)
            val bad = agent.call("create_business", "name" to "Salon", "description" to description, "timezone" to "Mars/Base")
            assertTrue(isError(bad) && text(bad).contains("timezone"), text(bad))
            val noName = agent.call("create_business", "name" to " ", "description" to description)
            assertTrue(isError(noName) && text(noName).contains("name"), text(noName))
            val badSite = agent.call("create_business", "name" to "Salon", "description" to description, "websiteUrl" to "javascript:x")
            assertTrue(isError(badSite) && text(badSite).contains("websiteUrl"), text(badSite))
            val badEmail = agent.call("create_business", "name" to "Salon", "description" to description, "contactEmail" to "nope")
            assertTrue(isError(badEmail) && text(badEmail).contains("contactEmail"), text(badEmail))
            // A refusal of a contact detail creates nothing.
            assertEquals(0, agent.ok("list_my_businesses")["businesses"]!!.a.size)

            // A read-only connection can't create.
            val reader = OAuthClientSim.business(api).register("Reader")
            val read = reader.connect(person, scope = "business:read").s("access_token")
            val res = reader.mcp(
                read, "tools/call", jsonObj("name" to "create_business", "arguments" to mapOf("name" to "X", "description" to "Y")),
            )
            assertEquals(HttpStatusCode.Forbidden, res.status)

            // The invalid email above used one of the day's three; two more go through, then the limit holds.
            repeat(2) { agent.ok("create_business", "name" to "Salon $it", "description" to description) }
            val fourth = agent.call("create_business", "name" to "One too many", "description" to description)
            assertTrue(isError(fourth) && text(fourth).startsWith("RATE_LIMITED"), text(fourth))
            assertEquals(2, agent.ok("list_my_businesses")["businesses"]!!.a.size)
        }
}
