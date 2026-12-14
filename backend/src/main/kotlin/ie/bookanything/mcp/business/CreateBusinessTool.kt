package ie.bookanything.mcp.business

import ie.bookanything.assistant.tools.AddressInput
import ie.bookanything.audit.Actor
import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.BusinessSettings
import ie.bookanything.business.SetupInstaller
import ie.bookanything.geo.GeocodeJobs
import ie.bookanything.http.Patch
import ie.bookanything.http.RateLimiter
import ie.bookanything.http.Validator
import ie.bookanything.mcp.McpResults
import ie.bookanything.mcp.McpTool
import ie.bookanything.mcp.OutputSchemas
import ie.bookanything.mcp.StrictArgs
import ie.bookanything.mcp.toolSchema
import ie.bookanything.oauth.Scope
import ie.bookanything.templates.BusinessDraftRequest
import ie.bookanything.templates.BusinessSetup
import ie.bookanything.templates.TemplateDraftGenerator
import io.modelcontextprotocol.kotlin.sdk.types.Tool
import io.modelcontextprotocol.kotlin.sdk.types.ToolAnnotations
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.serializer
import java.util.Currency
import java.util.Locale

/** Businesses a person may create through AI apps, across all of them: a day's worth for a real owner, not for a loop. */
val BUSINESS_MCP_CREATE = RateLimiter.Limit("mcp-create-business", 3, 86_400)

@Serializable
data class CreateBusinessArgs(
    val name: String,
    val description: String,
    val websiteUrl: String? = null,
    val country: String? = null,
    val timezone: String? = null,
    val address: AddressInput? = null,
    val phone: String? = null,
    val contactEmail: String? = null,
)

@Serializable
data class DraftedService(val name: String, val durationMinutes: Int, val priceCents: Int)

@Serializable
data class DraftedResource(val name: String, val kind: String)

@Serializable
data class CreatedBusiness(
    /** Its slug: pass it as `business` to the other tools. */
    val business: String,
    val name: String,
    val timezone: String,
    val currency: String,
    val services: List<DraftedService>,
    val resources: List<DraftedResource>,
    val bookingPageUrl: String,
    val dashboardUrl: String,
    val next: String,
)

/**
 * `create_business` (A4 to A6): creates a business with the person as its owner, on the Free plan, exactly as the
 * sign-up form does. The description and website are drafted into services, hours and policies by the same generator
 * ([ie.bookanything.templates.BusinessDraftGenerator]), and [SetupInstaller] creates it. It acts at once, without a
 * proposal, because it creates something new and changes nothing that exists.
 */
object CreateBusinessTool {
    const val NAME = "create_business"

    private val CREATE = ToolAnnotations(readOnlyHint = false, destructiveHint = false, idempotentHint = false, openWorldHint = false)

    private const val NEXT =
        "The business exists and is drafted. Go through it with the owner now: list_services, list_resources and " +
            "get_policies show what was drafted, with ids. Fix what they want changed (update_service, update_opening_hours, " +
            "create_service, archive_service, add_staff, update_policies, update_business_details). Until the business takes " +
            "its first booking, these changes go ahead when you call confirm_action after the owner agrees. Finish with " +
            "start_payments_setup and get_booking_page, and give the owner both links."

    fun tool() = McpTool<BusinessToolContext>(
        Tool(
            name = NAME,
            title = "Create a business",
            description = "Creates a new business on bookanything with you as its owner, on the Free plan, and drafts its " +
                "services, prices, opening hours and policies from the description (and the website, if given). It happens " +
                "at once, so ask the owner first. Use it when they have no business yet (list_my_businesses is empty) or " +
                "want another. Then check the draft with them.",
            inputSchema = toolSchema(listOf("name", "description")) {
                string("name", "The business's name")
                string(
                    "description",
                    "What the business does, in the owner's words: services, prices, hours, staff (up to 4000 characters)",
                )
                string("websiteUrl", "The business's own website, if it has one (https://...)")
                string("country", "Two-letter country code, e.g. IE or GB")
                string("timezone", "IANA timezone, e.g. Europe/Dublin")
                obj("address", "Where customers come", emptyList()) {
                    string("line1", "Street address")
                    string("line2", "Second line")
                    string("city", "Town or city")
                    string("postcode", "Postcode")
                }
                string("phone", "Phone number customers can call")
                string("contactEmail", "Email address customers can write to")
            },
            outputSchema = OutputSchemas.of(serializer<CreatedBusiness>()),
            annotations = CREATE,
        ),
        Scope.BUSINESS_WRITE,
    ) { args -> create(StrictArgs.decode(serializer<CreateBusinessArgs>(), args)) }

    private suspend fun BusinessToolContext.create(input: CreateBusinessArgs): JsonElement {
        // The sign-up form's own checks on what it sends to the draft and the business.
        val v = Validator()
        v.requireText(input.name, "name", 100)
        v.requireText(input.description, "description", 4000)
        v.url(input.websiteUrl, "websiteUrl")
        val country = input.country?.let { v.country(it, "country") }
        val zone = input.timezone?.let { v.zone(it, "timezone") }
        v.throwIfInvalid()
        limitUser(BUSINESS_MCP_CREATE)

        val user = principal.user
        val request = BusinessDraftRequest(input.description.trim(), input.websiteUrl?.trim()?.ifEmpty { null })
        val drafted = withContext(Dispatchers.IO) { ctx.draftGenerator.generate(request, user.id) }
        val draft = if (SetupInstaller.validate(drafted).isValid) drafted else TemplateDraftGenerator().generate(request)
        val setup = draft.copy(
            name = input.name.trim(), slug = null, timezone = zone?.id ?: draft.timezone, country = country ?: draft.country,
            currency = country?.let(::currencyOf) ?: draft.currency,
        )
        val actor = Actor.agent(user.id, principal.clientId)
        val created = withContext(Dispatchers.IO) {
            ctx.db.tx { conn ->
                val id = SetupInstaller.install(conn, setup, user.id, actor)
                val row = BusinessRepository.findById(conn, id)!!
                contactPatch(input)?.let { patch ->
                    // The settings page's own rules for these fields; a refusal rolls the whole business back.
                    val updated = BusinessSettings.apply(row, patch)
                    BusinessRepository.update(conn, updated)
                    if (updated.address != row.address) GeocodeJobs.enqueue(conn, id)
                }
                row
            }
        }
        return McpResults.encode(serializer(), result(created.slug, created.name, setup))
    }

    private fun BusinessToolContext.result(slug: String, name: String, setup: BusinessSetup) = CreatedBusiness(
        slug, name, setup.timezone, setup.currency,
        setup.services.map { DraftedService(it.name, it.durationMinutes, it.priceCents) },
        setup.resources.map { DraftedResource(it.name, it.kind) },
        ctx.config.urls.bookingPage(slug), "${ctx.config.appBaseUrl}/dashboard/$slug", NEXT,
    )

    private fun contactPatch(input: CreateBusinessArgs): Patch? {
        val fields = buildMap<String, JsonElement> {
            input.websiteUrl?.trim()?.ifEmpty { null }?.let { put("websiteUrl", JsonPrimitive(it)) }
            input.phone?.let { put("contactPhone", JsonPrimitive(it)) }
            input.contactEmail?.let { put("contactEmail", JsonPrimitive(it)) }
            input.address?.let { a ->
                val parts = listOf("line1" to a.line1, "line2" to a.line2, "city" to a.city, "postcode" to a.postcode)
                    .mapNotNull { (k, value) -> value?.let { k to JsonPrimitive(it) } }.toMap()
                if (parts.isNotEmpty()) put("address", JsonObject(parts))
            }
        }
        return fields.takeIf { it.isNotEmpty() }?.let { Patch(JsonObject(it)) }
    }

    /** The currency of [country], when it has one. */
    private fun currencyOf(country: String): String? =
        runCatching { Currency.getInstance(Locale.Builder().setRegion(country).build()).currencyCode }.getOrNull()
}
