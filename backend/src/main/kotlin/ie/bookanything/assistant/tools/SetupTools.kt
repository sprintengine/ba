package ie.bookanything.assistant.tools

import ie.bookanything.ai.JsonSchema.boolean
import ie.bookanything.ai.JsonSchema.integer
import ie.bookanything.ai.JsonSchema.nullable
import ie.bookanything.ai.JsonSchema.obj
import ie.bookanything.ai.JsonSchema.string
import ie.bookanything.auth.Role
import ie.bookanything.availability.AvailabilityRepository
import ie.bookanything.business.Address
import ie.bookanything.business.AgentChangeKind
import ie.bookanything.business.BusinessRepository
import ie.bookanything.business.BusinessRow
import ie.bookanything.business.BusinessSettings
import ie.bookanything.business.Policies
import ie.bookanything.http.Errors
import ie.bookanything.http.Patch
import ie.bookanything.services.ServiceCommands
import ie.bookanything.services.ServiceRepository
import ie.bookanything.services.toInput
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.serializer

@Serializable
data class AddressInput(val line1: String?, val line2: String?, val city: String?, val postcode: String?)

@Serializable
data class BusinessDetailsInput(
    val name: String?,
    val description: String?,
    val address: AddressInput?,
    val contactPhone: String?,
    val contactEmail: String?,
    val websiteUrl: String?,
)

/**
 * The business's name, description (the text its booking page shows), address and contact details, through the
 * settings page's own command ([BusinessSettings]), so every value is checked as the dashboard checks it.
 */
object UpdateBusinessDetails : WriteTool<BusinessDetailsInput> {
    override val name = "update_business_details"
    override val label = "Preparing new business details"
    override val minRole = Role.ADMIN
    override val input = serializer<BusinessDetailsInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes changing the business's name, description (the text on its booking page), address, phone, contact email " +
            "or website. Give only what changes; null keeps a value. Nothing changes until the user confirms."
    override val schema = obj(
        "name" to nullable(string("The business's name, or null to keep it")),
        "description" to nullable(string("A short description shown on the booking page (up to 2000 characters), or null")),
        "address" to nullable(
            obj(
                "line1" to nullable(string("Street address, or null to keep")),
                "line2" to nullable(string("Second line, or null to keep")),
                "city" to nullable(string("Town or city, or null to keep")),
                "postcode" to nullable(string("Postcode, or null to keep")),
            ),
        ),
        "contactPhone" to nullable(string("Phone number customers can call, or null to keep")),
        "contactEmail" to nullable(string("Email address customers can write to, or null to keep")),
        "websiteUrl" to nullable(string("The business's own website (https://...), or null to keep")),
    )

    /** The settings patch [input] makes: only the fields it gives. */
    private fun patch(input: BusinessDetailsInput): Patch {
        val fields = buildMap<String, JsonElement> {
            input.name?.let { put("name", JsonPrimitive(it)) }
            input.description?.let { put("description", JsonPrimitive(it)) }
            input.contactPhone?.let { put("contactPhone", JsonPrimitive(it)) }
            input.contactEmail?.let { put("contactEmail", JsonPrimitive(it)) }
            input.websiteUrl?.let { put("websiteUrl", JsonPrimitive(it)) }
            input.address?.let { a ->
                val parts = listOf("line1" to a.line1, "line2" to a.line2, "city" to a.city, "postcode" to a.postcode)
                    .mapNotNull { (k, v) -> v?.let { k to JsonPrimitive(it) } }.toMap()
                if (parts.isNotEmpty()) put("address", JsonObject(parts))
            }
        }
        if (fields.isEmpty()) throw Errors.invalid("Give at least one detail to change.")
        return Patch(JsonObject(fields))
    }

    override fun propose(ctx: ToolContext, input: BusinessDetailsInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val patch = patch(input)
        val before = ctx.read { conn -> BusinessRepository.findById(conn, ctx.access.businessId) } ?: throw Errors.notFound("business")
        val after = BusinessSettings.apply(before, patch)
        val changes = detailChanges(before, after).filter { it.before != it.after }
        return Proposal(
            title = "Update business details",
            summary = changes.joinToString(", ") { it.label.lowercase() }.replaceFirstChar { it.uppercase() }.ifEmpty { "No change" },
            changes = changes,
            confirmLabel = "Update details",
        )
    }

    private fun detailChanges(b: BusinessRow, a: BusinessRow) = listOf(
        ProposalChange("Name", b.name, a.name),
        ProposalChange("Description", b.description, a.description),
        ProposalChange("Address", addressLine(b.address), addressLine(a.address)),
        ProposalChange("Phone", b.contactPhone, a.contactPhone),
        ProposalChange("Contact email", b.contactEmail, a.contactEmail),
        ProposalChange("Website", b.websiteUrl, a.websiteUrl),
    )

    private fun addressLine(a: Address) = listOfNotNull(a.line1, a.line2, a.city, a.postcode).joinToString(", ").ifEmpty { null }

    override fun execute(ctx: ToolContext, run: Execution, input: BusinessDetailsInput): ActionResult {
        BusinessSettings.update(run.conn, ctx.access, patch(input))
        return ActionResult("Updated the business details.", listOf(ActionLink("Open settings", "settings/general")))
    }
}

@Serializable
data class PoliciesInput(
    val minNoticeMinutes: Int?,
    val maxAdvanceDays: Int?,
    val cancellationNoticeHours: Int?,
    val lateCancellationRefundPercent: Int?,
    val holdMinutes: Int?,
    val allowCustomerCancel: Boolean?,
    val allowCustomerReschedule: Boolean?,
    val bookingsNeedApproval: Boolean?,
)

/**
 * The booking policies (through the settings page's own command, checked as onboarding checks them) and, for
 * "bookings need approval", every active service's own approval setting (through the services page's command).
 */
object UpdatePolicies : WriteTool<PoliciesInput> {
    override val name = "update_policies"
    override val label = "Preparing new booking rules"
    override val minRole = Role.ADMIN
    override val input = serializer<PoliciesInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes new booking policies: how much notice a booking needs, how far ahead customers can book, the " +
            "cancellation window and the refund for a late cancellation, how long an unpaid booking is held, whether customers " +
            "may cancel or move bookings themselves, and whether every booking needs approval. Give only what changes; null " +
            "keeps a value. Nothing changes until the user confirms."
    override val schema = obj(
        "minNoticeMinutes" to nullable(integer("Least notice for a booking, in minutes, or null to keep")),
        "maxAdvanceDays" to nullable(integer("How many days ahead customers can book, or null to keep")),
        "cancellationNoticeHours" to nullable(integer("Hours before the start when a customer can still cancel in full, or null")),
        "lateCancellationRefundPercent" to nullable(integer("Percent refunded for a later cancellation (0 to 100), or null")),
        "holdMinutes" to nullable(integer("Minutes an unpaid booking is held for payment (${Policies.HOLD_MINUTES}), or null")),
        "allowCustomerCancel" to nullable(boolean("Customers may cancel their own bookings, or null to keep")),
        "allowCustomerReschedule" to nullable(boolean("Customers may move their own bookings, or null to keep")),
        "bookingsNeedApproval" to nullable(boolean("Every service's bookings wait for the business to approve them, or null")),
    )

    private fun policyPatch(input: PoliciesInput): JsonObject? {
        val fields = listOf(
            "minNoticeMinutes" to input.minNoticeMinutes, "maxAdvanceDays" to input.maxAdvanceDays,
            "cancellationNoticeHours" to input.cancellationNoticeHours,
            "lateCancellationRefundPercent" to input.lateCancellationRefundPercent, "holdMinutes" to input.holdMinutes,
            "allowCustomerCancel" to input.allowCustomerCancel, "allowCustomerReschedule" to input.allowCustomerReschedule,
        ).mapNotNull { (k, v) ->
            when (v) {
                null -> null
                is Int -> k to JsonPrimitive(v)
                else -> k to JsonPrimitive(v as Boolean)
            }
        }.toMap()
        return fields.takeIf { it.isNotEmpty() }?.let(::JsonObject)
    }

    /** The active services whose approval setting would change. */
    private fun approvalChanges(ctx: ToolContext, conn: java.sql.Connection, input: PoliciesInput) =
        input.bookingsNeedApproval?.let { wanted ->
            ServiceRepository.list(conn, ctx.access.businessId).filter { it.isActive && it.requiresApproval != wanted }
        }.orEmpty()

    override fun propose(ctx: ToolContext, input: PoliciesInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val policies = policyPatch(input)
        if (policies == null && input.bookingsNeedApproval == null) throw Errors.invalid("Give at least one booking rule to change.")
        val (before, services) = ctx.read { conn ->
            (BusinessRepository.findById(conn, ctx.access.businessId) ?: throw Errors.notFound("business")) to
                approvalChanges(ctx, conn, input)
        }
        val after = policies?.let { BusinessSettings.apply(before, Patch(JsonObject(mapOf("policies" to it)))).policies } ?: before.policies
        val changes = policyChanges(before.policies, after).filter { it.before != it.after }
        val approval = input.bookingsNeedApproval
        return Proposal(
            title = "Update booking rules",
            summary = (changes.map { it.label.lowercase() } + listOfNotNull("approval".takeIf { services.isNotEmpty() }))
                .joinToString(", ").replaceFirstChar { it.uppercase() }.ifEmpty { "No change" },
            changes = changes,
            items = services.map {
                ProposalItem(
                    it.name,
                    if (approval ==
                        true
                    ) {
                        "You approve each booking"
                    } else {
                        "Bookings are confirmed straight away"
                    },
                )
            },
            confirmLabel = "Update rules",
        )
    }

    private fun policyChanges(b: Policies, a: Policies) = listOf(
        ProposalChange("Shortest notice to book", "${b.minNoticeMinutes} min", "${a.minNoticeMinutes} min"),
        ProposalChange("How far ahead to book", "${b.maxAdvanceDays} days", "${a.maxAdvanceDays} days"),
        ProposalChange("Free cancellation until", "${b.cancellationNoticeHours} hours before", "${a.cancellationNoticeHours} hours before"),
        ProposalChange("Refund if cancelled later", "${b.lateCancellationRefundPercent}%", "${a.lateCancellationRefundPercent}%"),
        ProposalChange("Time to pay", "${b.holdMinutes} min", "${a.holdMinutes} min"),
        ProposalChange("Customers can cancel", yesNo(b.allowCustomerCancel), yesNo(a.allowCustomerCancel)),
        ProposalChange("Customers can change the time", yesNo(b.allowCustomerReschedule), yesNo(a.allowCustomerReschedule)),
    )

    private fun yesNo(value: Boolean) = if (value) "Yes" else "No"

    override fun execute(ctx: ToolContext, run: Execution, input: PoliciesInput): ActionResult {
        policyPatch(input)?.let { BusinessSettings.update(run.conn, ctx.access, Patch(JsonObject(mapOf("policies" to it)))) }
        approvalChanges(ctx, run.conn, input).forEach { s ->
            val updated = s.toInput().copy(requiresApproval = input.bookingsNeedApproval!!)
            ServiceCommands.update(run.conn, ctx.access, java.util.UUID.fromString(s.id), updated, run.actor)
        }
        return ActionResult("Updated your booking rules.", listOf(ActionLink("Open booking rules", "settings/policies")))
    }
}

@Serializable
data class BookingPageView(
    val url: String,
    val takingBookings: Boolean,
    /** What stops it taking bookings, in plain words; empty when it is. */
    val missing: List<String>,
)

/** The booking page's link, and whether customers can book there now (the dashboard checklist's own checks). */
object GetBookingPage : ReadTool<NoInput> {
    override val name = "get_booking_page"
    override val label = "Checking the booking page"
    override val minRole = Role.STAFF
    override val input = serializer<NoInput>()
    override val description =
        "The business's booking page: its link, whether it is taking bookings, and what is missing if it isn't (a " +
            "service, opening hours, payments). Call it at the end of setup to give the owner the link."
    override val schema = obj()

    override fun run(ctx: ToolContext, input: NoInput): ToolOutput {
        val b = ctx.business
        val missing = ctx.read { conn ->
            listOfNotNull(
                "The business isn't published yet.".takeIf { b.status != "active" },
                "It has no active service.".takeIf { !ServiceRepository.anyActive(conn, b.id) },
                "No one has opening hours.".takeIf { !AvailabilityRepository.anyRules(conn, b.id) },
                "A service is paid online, and payments aren't set up yet (start_payments_setup)."
                    .takeIf { !ctx.payments.chargesEnabled(b) && ServiceRepository.anyNeedsOnlinePayment(conn, b.id) },
            )
        }
        val view = BookingPageView(ctx.urls.bookingPage(b.slug), missing.isEmpty(), missing)
        return ToolViews.output(
            serializer<BookingPageView>(), view, if (missing.isEmpty()) "Taking bookings" else "Not taking bookings yet",
        )
    }
}

@Serializable
data class PaymentsSetupView(
    /** The payments page on bookanything, where the owner starts Stripe's onboarding, signed in. */
    val url: String,
    val chargesEnabled: Boolean,
    val next: String,
)

/**
 * Where the owner sets up online payments. Stripe needs the owner in person (identity checks), and its onboarding links
 * are short-lived and single-use, so this gives the payments page on bookanything, which starts onboarding when they open it.
 */
object StartPaymentsSetup : ReadTool<NoInput> {
    override val name = "start_payments_setup"
    override val label = "Finding the payments setup"
    override val minRole = Role.OWNER
    override val input = serializer<NoInput>()
    override val description =
        "Gives the link where the owner sets up online payments with Stripe, and whether payments already work. You " +
            "can't finish this for them: Stripe checks the owner's identity, so they open the link themselves."
    override val schema = obj()

    override fun run(ctx: ToolContext, input: NoInput): ToolOutput {
        val b = ctx.business
        val enabled = ctx.payments.chargesEnabled(b)
        val view = PaymentsSetupView(
            "${ctx.urls.base}/dashboard/${b.slug}/settings/payments", enabled,
            if (enabled) {
                "Payments already work: customers can pay online."
            } else {
                "Give the owner this link. They sign in and follow Stripe's steps there; only they can do it."
            },
        )
        return ToolViews.output(serializer<PaymentsSetupView>(), view, if (enabled) "Payments are set up" else "Payments aren't set up yet")
    }
}
