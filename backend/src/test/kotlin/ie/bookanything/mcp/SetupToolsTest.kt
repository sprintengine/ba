package ie.bookanything.mcp

import ie.bookanything.assistant.tools.ToolRegistry
import ie.bookanything.assistant.tools.WriteTool
import ie.bookanything.oauth.jsonObj
import ie.bookanything.payments.NoPaymentProvider
import ie.bookanything.support.Api
import ie.bookanything.support.Clinic
import ie.bookanything.support.Fixtures
import ie.bookanything.support.OAuthClientSim
import ie.bookanything.support.OAuthClientSim.Companion.data
import ie.bookanything.support.OAuthClientSim.Companion.isError
import ie.bookanything.support.OAuthClientSim.Companion.text
import ie.bookanything.support.Roles
import ie.bookanything.support.TestEnv
import ie.bookanything.support.TestUser
import ie.bookanything.support.a
import ie.bookanything.support.arr
import ie.bookanything.support.assertStatus
import ie.bookanything.support.jsonOf
import ie.bookanything.support.o
import ie.bookanything.support.obj
import ie.bookanything.support.s
import ie.bookanything.support.withApp
import io.ktor.http.HttpStatusCode
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * The setup tools (docs/specs/agent-setup.md A7 to A10): each one's role, the dashboard's checks on its values, and
 * the approval rules: setup changes go ahead on the app's confirm until the business's first booking, then follow the
 * normal rules.
 */
class SetupToolsTest {
    private class Connected(val sim: OAuthClientSim, val token: String) {
        suspend fun call(tool: String, vararg args: Pair<String, Any?>): JsonObject = sim.call(token, tool, jsonObj(*args))

        suspend fun ok(tool: String, vararg args: Pair<String, Any?>): JsonObject {
            val res = call(tool, *args)
            assertFalse(isError(res), "$tool: ${text(res)}")
            return data(res)
        }

        /** Proposes and confirms, expecting it to go ahead on the app's confirm. */
        suspend fun apply(tool: String, vararg args: Pair<String, Any?>): JsonObject {
            val proposed = ok(tool, *args)
            assertEquals("awaiting_confirmation", proposed.s("status"), "$tool: $proposed")
            val confirmed = ok("confirm_action", "proposalId" to proposed.s("proposalId"))
            assertEquals("confirmed", confirmed.s("status"), "$tool: $confirmed")
            return confirmed
        }

        suspend fun refused(tool: String, vararg args: Pair<String, Any?>): String {
            val res = call(tool, *args)
            assertTrue(isError(res), "$tool should be refused: $res")
            return text(res)
        }
    }

    private suspend fun connect(api: Api, user: TestUser): Connected {
        val sim = OAuthClientSim.business(api).register("Claude")
        return Connected(sim, sim.connect(user).s("access_token"))
    }

    private fun absent(value: JsonElement?) = value == null || value is JsonNull

    private suspend fun services(api: Api, clinic: Clinic) = api.get("${clinic.base}/services", clinic.owner.token).arr().map { it.o }

    private suspend fun resources(api: Api, clinic: Clinic) = api.get("${clinic.base}/resources", clinic.owner.token).arr().map { it.o }

    private val weekday = listOf(mapOf("dayOfWeek" to 1, "intervals" to listOf(mapOf("start" to "09:00", "end" to "17:00"))))

    /** One change from each setup tool, for a clinic, with the check that it happened. */
    private class Case(val tool: String, val args: (Clinic) -> Array<Pair<String, Any?>>, val applied: suspend (Clinic) -> Boolean)

    private fun cases(api: Api) = listOf(
        Case("update_business_details", { arrayOf("name" to "Renamed Clinic", "contactEmail" to "desk@clinic.example") }) { c ->
            api.get(c.base, c.owner.token).obj().let { it.s("name") == "Renamed Clinic" && it.s("contactEmail") == "desk@clinic.example" }
        },
        Case(
            "create_service",
            { c ->
                arrayOf(
                    "name" to "Massage", "durationMinutes" to 30, "priceCents" to 4000, "paymentMode" to "at_venue",
                    "resourceIds" to listOf(c.resource("Alex")),
                )
            },
        ) { c -> services(api, c).any { it.s("name") == "Massage" && it.s("paymentMode") == "at_venue" } },
        Case("archive_service", { c -> arrayOf("serviceId" to c.service("Buffered")) }) { c ->
            services(api, c).none { it.s("name") == "Buffered" && it["isActive"]!!.jsonPrimitive.content == "true" }
        },
        Case("add_staff", { c -> arrayOf("name" to "Sam", "hours" to weekday, "serviceIds" to listOf(c.service("Consult"))) }) { c ->
            val sam = resources(api, c).firstOrNull { it.s("name") == "Sam" }?.s("id")
            sam != null && services(api, c).single { it.s("name") == "Consult" }["requirements"]!!.a.first().o["resourceIds"]!!.a
                .any { it.jsonPrimitive.content == sam }
        },
        Case("remove_staff", { c -> arrayOf("resourceId" to c.resource("Blake")) }) { c ->
            resources(api, c).none { it.s("name") == "Blake" && it["isActive"]!!.jsonPrimitive.content == "true" }
        },
        Case("create_resource", { arrayOf("name" to "Room 2", "kind" to "space", "hours" to weekday) }) { c ->
            resources(api, c).any { it.s("name") == "Room 2" && it.s("kind") == "space" }
        },
        Case("update_policies", { arrayOf("holdMinutes" to 20, "bookingsNeedApproval" to true) }) { c ->
            api.get(c.base, c.owner.token).obj()["policies"]!!.o["holdMinutes"]!!.jsonPrimitive.content == "20" &&
                services(api, c).filter { it["isActive"]!!.jsonPrimitive.content == "true" }
                    .all { it["requiresApproval"]!!.jsonPrimitive.content == "true" }
        },
        Case("update_service", { c -> arrayOf("serviceId" to c.service("Consult"), "priceCents" to 1500) }) { c ->
            services(api, c).single { it.s("name") == "Consult" }["priceCents"]!!.jsonPrimitive.content == "1500"
        },
        Case("update_opening_hours", { c ->
            arrayOf(
                // Several resources in one change still go ahead before the first booking.
                "resourceIds" to listOf(c.resource("Alex"), c.resource("Room")),
                "days" to listOf(mapOf("dayOfWeek" to 3, "intervals" to emptyList<Any>())),
            )
        }) { c ->
            Fixtures.sqlOne(
                "SELECT count(*) FROM availability_rules WHERE resource_id IN (?::uuid, ?::uuid) AND day_of_week = 3",
                c.resource("Alex"), c.resource("Room"),
            ) { it.getInt(1) } == 0
        },
    )

    @Test
    fun `A9 - before the first booking, every setup change goes ahead when the app confirms it`() = withApp { api ->
        val clinic = Fixtures.clinic(api) // no bookings, and no kind of change auto-approved
        val owner = connect(api, clinic.owner)
        for (case in cases(api)) {
            val proposed = owner.ok(case.tool, *case.args(clinic))
            assertEquals("awaiting_confirmation", proposed.s("status"), "${case.tool}: $proposed")
            assertTrue(absent(proposed["approvalUrl"]), case.tool)
            assertFalse(case.applied(clinic), "${case.tool} changed something before it was confirmed")
            assertEquals("confirmed", owner.ok("confirm_action", "proposalId" to proposed.s("proposalId")).s("status"), case.tool)
            assertTrue(case.applied(clinic), "${case.tool} didn't happen")
        }
        // Audited as the app, approved by the app.
        val approvedBy = Fixtures.sqlAll(
            "SELECT summary->>'approvedBy' FROM audit_events WHERE business_id = ?::uuid AND action = 'assistant.action_confirmed'",
            clinic.id,
        )
        assertEquals(cases(api).size, approvedBy.size)
        assertTrue(approvedBy.all { it == "app" })
    }

    @Test
    fun `A10 - after the first booking, setup changes wait for the member's approval like every other change`() = withApp { api ->
        val clinic = Fixtures.clinic(api)
        val owner = connect(api, clinic.owner)
        // Proposed before the first booking, confirmed after it: it now waits for approval.
        val early = owner.ok("update_business_details", "name" to "Early Name")
        assertEquals("awaiting_confirmation", early.s("status"))
        Fixtures.book(api, clinic, "Consult", "2026-10-07T10:00:00+01:00")
        val switched = owner.ok("confirm_action", "proposalId" to early.s("proposalId"))
        assertEquals("awaiting_approval", switched.s("status"))
        assertFalse(api.get(clinic.base, clinic.owner.token).obj().s("name") == "Early Name")

        for (case in cases(api)) {
            val proposed = owner.ok(case.tool, *case.args(clinic))
            assertEquals("awaiting_approval", proposed.s("status"), "${case.tool}: $proposed")
            val waiting = owner.ok("confirm_action", "proposalId" to proposed.s("proposalId"))
            assertEquals("awaiting_approval", waiting.s("status"), case.tool)
            assertFalse(case.applied(clinic), "${case.tool} went ahead without approval")
            owner.ok("cancel_action", "proposalId" to proposed.s("proposalId"))
        }

        // The owner's own choice still applies: with settings auto-approved, the app confirms them again.
        Fixtures.allowAgents(api, clinic, listOf("settings"))
        owner.apply("update_business_details", "name" to "Later Name")
        assertEquals("Later Name", api.get(clinic.base, clinic.owner.token).obj().s("name"))
    }

    @Test
    fun `A9 - inviting someone always needs the member's approval, even before the first booking`() {
        withApp { app ->
            val clinic = Fixtures.clinic(app)
            val owner = connect(app, clinic.owner)
            val proposed = owner.ok(
                "invite_member", "email" to "sam@clinic.example", "role" to "staff",
                "resourceId" to clinic.resource("Alex"),
            )
            assertEquals("awaiting_approval", proposed.s("status"))
            assertEquals("awaiting_approval", owner.ok("confirm_action", "proposalId" to proposed.s("proposalId")).s("status"))
            suspend fun invited() = app.get("${clinic.base}/team", clinic.owner.token).arr().any { it.s("email") == "sam@clinic.example" }
            assertFalse(invited())

            // The member approves it on bookanything: the invitation is sent.
            val approve = app.post("${clinic.base}/agent-requests/${proposed.s("proposalId")}/approve", jsonOf(), clinic.owner.token)
            assertEquals("confirmed", approve.obj()["action"]!!.o.s("status"))
            val team = app.get("${clinic.base}/team", clinic.owner.token).arr()
            assertTrue(team.any { it.s("email") == "sam@clinic.example" && it.s("role") == "staff" }, team.toString())
        }
    }

    @Test
    fun `A7 - each tool is for its role, and the in-app assistant has them too`() = withApp { api ->
        val clinic = Fixtures.allowAgents(api, Fixtures.clinic(api))
        val roles = Roles.of(api, clinic)
        val staff = connect(api, roles.staff)
        val admin = connect(api, roles.admin)
        val adminOnly = cases(api).map { it.tool }.filter { it != "update_opening_hours" } + "invite_member"
        for (tool in adminOnly) {
            val args = cases(api).firstOrNull { it.tool == tool }?.args?.invoke(clinic)
                ?: arrayOf("email" to "x@clinic.example", "role" to "staff")
            // Not offered to staff at all, and refused if called anyway.
            staff.refused(tool, *args)
            assertFalse(isError(admin.call(tool, *args)), tool)
        }
        // For any member: the booking page.
        val page = staff.ok("get_booking_page")["data"]!!.o
        assertEquals("http://localhost:3000/${clinic.slug}", page.s("url"))
        assertEquals("true", page["takingBookings"]!!.jsonPrimitive.content)
        // Owners only: payments.
        admin.refused("start_payments_setup")
        // An admin here who owns another business is offered it, and told it is for owners here.
        admin.ok("create_business", "name" to "Admin's Own", "description" to "A dog groomer.")
        val here = admin.refused("start_payments_setup", "business" to clinic.slug)
        assertTrue(here.startsWith("FORBIDDEN") && here.contains("is for owners"), here)
        val payments = connect(api, clinic.owner).ok("start_payments_setup")["data"]!!.o
        assertEquals("http://localhost:3000/dashboard/${clinic.slug}/settings/payments", payments.s("url"))

        // Bo has the same tools (the in-app assistant and the business MCP share ToolRegistry).
        val setup = listOf(
            "update_business_details", "create_service", "archive_service", "add_staff", "remove_staff", "create_resource",
            "invite_member", "update_policies", "start_payments_setup", "get_booking_page",
        )
        setup.forEach { assertTrue(ToolRegistry.DEFAULT.find(it) != null, it) }
        val setupWrites = ToolRegistry.DEFAULT.all.filterIsInstance<WriteTool<*>>().filter { it.setup }.map { it.name }.toSet()
        assertEquals(
            setup.toSet() - setOf("invite_member", "start_payments_setup", "get_booking_page") +
                setOf("update_service", "update_opening_hours"),
            setupWrites,
        )
    }

    @Test
    fun `A8 - every value is checked as the dashboard checks it`() = withApp { api ->
        val clinic = Fixtures.clinic(api)
        val other = Fixtures.clinic(api)
        val owner = connect(api, clinic.owner)
        fun String.has(vararg parts: String) = parts.all { contains(it) }

        assertTrue(owner.refused("update_business_details", "contactEmail" to "nope").has("INVALID_REQUEST", "contactEmail"))
        assertTrue(owner.refused("update_business_details", "websiteUrl" to "javascript:alert(1)").has("websiteUrl"))
        assertTrue(owner.refused("update_business_details").has("at least one"))

        val alex = clinic.resource("Alex")
        fun service(vararg extra: Pair<String, Any?>) =
            arrayOf("name" to "Massage", "durationMinutes" to 30, "priceCents" to 4000, "resourceIds" to listOf(alex), *extra)
        assertTrue(owner.refused("create_service", *service("durationMinutes" to 3)).has("durationMinutes"))
        assertTrue(owner.refused("create_service", *service("paymentMode" to "deposit")).has("depositCents"))
        assertTrue(owner.refused("create_service", *service("resourceIds" to emptyList<String>())).has("resourceIds"))
        assertTrue(owner.refused("create_service", *service("resourceIds" to listOf(other.resource("Alex")))).has("NOT_FOUND"))

        assertTrue(owner.refused("archive_service", "serviceId" to other.service("Consult")).has("NOT_FOUND"))
        assertTrue(owner.refused("archive_service", "serviceId" to "not-an-id").has("serviceId"))

        val badDay = listOf(mapOf("dayOfWeek" to 8, "intervals" to emptyList<Any>()))
        val backwards = listOf(mapOf("dayOfWeek" to 1, "intervals" to listOf(mapOf("start" to "17:00", "end" to "09:00"))))
        assertTrue(owner.refused("add_staff", "name" to "Sam", "hours" to badDay).has("hours"))
        assertTrue(owner.refused("add_staff", "name" to "Sam", "hours" to backwards).has("INVALID_REQUEST"))
        assertTrue(owner.refused("add_staff", "name" to " ", "hours" to weekday).has("name"))
        val elsewhere = listOf(other.service("Consult"))
        assertTrue(owner.refused("add_staff", "name" to "Sam", "hours" to weekday, "serviceIds" to elsewhere).has("NOT_FOUND"))

        assertTrue(owner.refused("remove_staff", "resourceId" to clinic.resource("Room")).has("NOT_FOUND"))
        assertTrue(owner.refused("create_resource", "name" to "Sam", "kind" to "person", "hours" to weekday).has("kind"))
        val empty = owner.refused("create_resource", "name" to "Room 2", "kind" to "space", "capacity" to 0, "hours" to weekday)
        assertTrue(empty.has("capacity"))

        assertTrue(owner.refused("invite_member", "email" to "nope", "role" to "staff").has("email"))
        assertTrue(owner.refused("invite_member", "email" to "x@clinic.example", "role" to "boss").has("role"))
        assertTrue(owner.refused("invite_member", "email" to clinic.owner.email, "role" to "staff").has("CONFLICT"))

        assertTrue(owner.refused("update_policies", "holdMinutes" to 1).has("holdMinutes"))
        assertTrue(owner.refused("update_policies", "lateCancellationRefundPercent" to 150).has("lateCancellationRefundPercent"))
        assertTrue(owner.refused("update_policies").has("at least one"))

        // Nothing was stored for any of them.
        assertEquals(0, Fixtures.sqlOne("SELECT count(*) FROM assistant_actions WHERE business_id = ?::uuid", clinic.id) { it.getInt(1) })
    }

    @Test
    fun `A9 - inviting someone needs approval even when the owner auto-approves settings`() = withApp { api ->
        val clinic = Fixtures.allowAgents(api, Fixtures.clinic(api), listOf("settings"))
        val owner = connect(api, clinic.owner)
        val proposed = owner.ok("invite_member", "email" to "new.owner@clinic.example", "role" to "owner")
        assertEquals("awaiting_approval", proposed.s("status"))
        assertEquals("awaiting_approval", owner.ok("confirm_action", "proposalId" to proposed.s("proposalId")).s("status"))
        val team = api.get("${clinic.base}/team", clinic.owner.token).arr()
        assertFalse(team.any { it.s("email") == "new.owner@clinic.example" }, team.toString())
    }

    @Test
    fun `add_staff joins the staff requirement, not a room listed first, and gives a room-only service one`() = withApp { api ->
        val clinic = Fixtures.clinic(api)
        val owner = connect(api, clinic.owner)
        val room = clinic.resource("Room")
        val alex = clinic.resource("Alex")
        suspend fun service(name: String, vararg requirements: Pair<String, String>): String {
            val created = api.post(
                "${clinic.base}/services",
                jsonOf(
                    "name" to name, "durationMinutes" to 30, "priceCents" to 0, "paymentMode" to "free",
                    "requirements" to requirements.mapIndexed { i, (label, id) ->
                        mapOf("label" to label, "resourceIds" to listOf(id), "sortOrder" to i)
                    },
                ),
                clinic.owner.token,
            )
            assertStatus(HttpStatusCode.Created, created)
            return created.obj().s("id")
        }
        val roomFirst = service("Room first", "Room" to room, "Therapist" to alex)
        val roomOnly = service("Room only", "Room" to room)

        owner.apply(
            "add_staff", "name" to "Sam", "serviceIds" to listOf(roomFirst, roomOnly),
            "hours" to listOf(mapOf("dayOfWeek" to 3, "intervals" to listOf(mapOf("start" to "09:00", "end" to "12:00")))),
        )
        val sam = resources(api, clinic).single { it.s("name") == "Sam" }.s("id")
        fun pools(id: String, all: List<JsonObject>) = all.single { it.s("id") == id }["requirements"]!!.a
            .sortedBy { it.o["sortOrder"]!!.jsonPrimitive.content.toInt() }
            .map { r -> r.o["resourceIds"]!!.a.map { it.jsonPrimitive.content }.toSet() }
        val all = services(api, clinic)
        assertEquals(listOf(setOf(room), setOf(alex, sam)), pools(roomFirst, all))
        assertEquals(listOf(setOf(room), setOf(sam)), pools(roomOnly, all))
    }

    @Test
    fun `add_staff fills the staff requirement that remove_staff left empty`() = withApp { api ->
        val clinic = Fixtures.clinic(api)
        val owner = connect(api, clinic.owner)
        val buffered = clinic.service("Buffered")
        fun requirements(all: List<JsonObject>) = all.single { it.s("id") == buffered }["requirements"]!!.a
        val before = requirements(services(api, clinic)).size

        // Blake is the only one who does Buffered: the owner swaps them for Sarah.
        owner.apply("remove_staff", "resourceId" to clinic.resource("Blake"))
        owner.apply(
            "add_staff", "name" to "Sarah", "serviceIds" to listOf(buffered),
            "hours" to listOf(mapOf("dayOfWeek" to 3, "intervals" to listOf(mapOf("start" to "09:00", "end" to "12:00")))),
        )
        val sarah = resources(api, clinic).single { it.s("name") == "Sarah" }.s("id")
        val after = requirements(services(api, clinic))
        assertEquals(before, after.size, after.toString())
        assertTrue(after.any { r -> r.o["resourceIds"]!!.a.map { it.jsonPrimitive.content } == listOf(sarah) }, after.toString())
    }

    @Test
    fun `the tools tell the agent what would go wrong, and a new member of staff becomes bookable`() = withApp { api ->
        val clinic = Fixtures.clinic(api)
        val owner = connect(api, clinic.owner)
        // Blake is the only one who does Buffered: removing them says so.
        val removal = owner.ok("remove_staff", "resourceId" to clinic.resource("Blake"))
        assertTrue(removal["items"]!!.a.any { it.s("title") == "Buffered" }, removal.toString())
        assertEquals(true, removal["destructive"]!!.jsonPrimitive.content.toBoolean())
        owner.ok("cancel_action", "proposalId" to removal.s("proposalId"))

        // A new service with a new member of staff: customers can book it on their day.
        val created = owner.apply(
            "add_staff", "name" to "Sam",
            "hours" to listOf(mapOf("dayOfWeek" to 3, "intervals" to listOf(mapOf("start" to "09:00", "end" to "12:00")))),
        )
        assertTrue(created.s("message").contains("resource id"))
        val sam = resources(api, clinic).single { it.s("name") == "Sam" }.s("id")
        owner.apply(
            "create_service", "name" to "Massage", "durationMinutes" to 60, "priceCents" to 0, "paymentMode" to "free",
            "resourceIds" to listOf(sam),
        )
        val massage = services(api, clinic).single { it.s("name") == "Massage" }.s("id")
        val days = api.get("${clinic.public}/availability?serviceId=$massage&from=2026-10-07&to=2026-10-07").obj()["days"]!!.a
        val slots = days.flatMap { d -> d.o["slots"]!!.a.map { it.s("start") } }
        assertTrue(slots.isNotEmpty() && slots.first().startsWith("2026-10-07T09:00"), slots.toString())
    }

    @Test
    fun `the booking page says what stops it taking bookings`() {
        withApp(TestEnv(payments = NoPaymentProvider())) { api ->
            val clinic = Fixtures.clinic(api)
            val owner = connect(api, clinic.owner)
            assertStatus(HttpStatusCode.OK, api.patch(clinic.base, jsonOf("status" to "draft"), clinic.owner.token))
            val page = owner.ok("get_booking_page")["data"]!!.o
            assertEquals("false", page["takingBookings"]!!.jsonPrimitive.content)
            val missing = page["missing"]!!.a.map { it.jsonPrimitive.content }
            assertTrue(missing.any { it.contains("published") } && missing.any { it.contains("payments") }, missing.toString())
            val payments = owner.ok("start_payments_setup")["data"]!!.o
            assertEquals("false", payments["chargesEnabled"]!!.jsonPrimitive.content)
        }
    }
}
