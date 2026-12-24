package ie.bookanything.assistant.tools

import ie.bookanything.ai.JsonSchema.boolean
import ie.bookanything.ai.JsonSchema.enum
import ie.bookanything.ai.JsonSchema.integer
import ie.bookanything.ai.JsonSchema.nullable
import ie.bookanything.ai.JsonSchema.obj
import ie.bookanything.ai.JsonSchema.string
import ie.bookanything.ai.JsonSchema.stringList
import ie.bookanything.auth.Role
import ie.bookanything.business.AgentChangeKind
import ie.bookanything.http.Errors
import ie.bookanything.http.parseUuid
import ie.bookanything.resources.ResourceDto
import ie.bookanything.resources.ResourceRepository
import ie.bookanything.services.PAYMENT_MODES
import ie.bookanything.services.ServiceCommands
import ie.bookanything.services.ServiceInput
import ie.bookanything.services.ServiceRepository
import ie.bookanything.services.ServiceRequirementInput
import ie.bookanything.services.validateService
import kotlinx.serialization.Serializable
import kotlinx.serialization.serializer
import java.sql.Connection

@Serializable
data class CreateServiceInput(
    val name: String,
    val description: String?,
    val durationMinutes: Int,
    val priceCents: Int,
    val bufferMinutes: Int?,
    val paymentMode: String?,
    val depositCents: Int?,
    val capacity: Int?,
    val requiresApproval: Boolean?,
    val resourceIds: List<String>,
)

/**
 * A new service, through the services page's own command. It needs one of the given staff or resources for each
 * booking: a service with none has no free times at all.
 */
object CreateService : WriteTool<CreateServiceInput> {
    override val name = "create_service"
    override val label = "Preparing a new service"
    override val minRole = Role.ADMIN
    override val input = serializer<CreateServiceInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes a new service customers can book: its name, length, price, the break after it, how it is paid, and the " +
            "staff or rooms that can do it (each booking takes one of them). Nothing changes until the user confirms."
    override val schema = obj(
        "name" to string("The service's name, e.g. Men's haircut"),
        "description" to nullable(string("A sentence for the booking page, or null")),
        "durationMinutes" to integer("Length in minutes (a multiple of 5)"),
        "priceCents" to integer("Price in minor units (EUR 45.00 = 4500); 0 for free"),
        "bufferMinutes" to nullable(integer("Break after each booking, in minutes, or null for none")),
        "paymentMode" to nullable(
            enum(PAYMENT_MODES, "full (paid online when booking), deposit, at_venue (paid in person) or free; null for full"),
        ),
        "depositCents" to nullable(integer("The deposit, for the deposit payment mode, else null")),
        "capacity" to nullable(integer("Places per session for a group class, or null for one customer at a time")),
        "requiresApproval" to nullable(boolean("Bookings wait for the business to approve them, or null for no")),
        "resourceIds" to stringList("Ids of the staff or rooms that can do it, from list_resources (at least one)"),
    )

    private fun serviceInput(ctx: ToolContext, resources: List<ResourceDto>, input: CreateServiceInput): ServiceInput {
        val people = resources.isNotEmpty() && resources.all { it.kind == "person" }
        return ServiceInput(
            name = input.name.trim(), description = input.description?.trim()?.ifEmpty { null }, durationMinutes = input.durationMinutes,
            bufferAfterMinutes = input.bufferMinutes ?: 0, priceCents = input.priceCents, paymentMode = input.paymentMode ?: "full",
            depositCents = input.depositCents, capacity = input.capacity ?: 1, requiresApproval = input.requiresApproval ?: false,
            requirements = listOf(
                ServiceRequirementInput(
                    label = if (people) ctx.business.vocabulary.resource else "Room or equipment", quantity = 1,
                    customerSelectable = people && resources.size > 1, resourceIds = resources.map { it.id },
                ),
            ),
        )
    }

    /** The resources [input] names, all of this business; unknown ones are refused. */
    private fun resources(ctx: ToolContext, conn: Connection, input: CreateServiceInput): List<ResourceDto> {
        if (input.resourceIds.isEmpty()) throw Errors.field("resourceIds", "Give at least one member of staff or room")
        return input.resourceIds.distinct().map { raw ->
            ResourceRepository.get(conn, ctx.access.businessId, parseUuid(raw, "resourceIds"))
                ?: throw Errors.notFound("staff member or room")
        }
    }

    override fun propose(ctx: ToolContext, input: CreateServiceInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val resources = ctx.read { conn -> resources(ctx, conn, input) }
        val service = serviceInput(ctx, resources, input)
        validateService(service).throwIfInvalid()
        val money = ToolViews.money(service.priceCents, ctx.business.currency)
        return Proposal(
            title = "Add ${service.name}",
            summary = "${service.durationMinutes} min, $money, with ${resources.joinToString(", ") { it.name }}",
            changes = listOfNotNull(
                ProposalChange("Service", null, service.name),
                ProposalChange("Length", null, "${service.durationMinutes} min"),
                ProposalChange("Price", null, money),
                ProposalChange("Break after", null, "${service.bufferAfterMinutes} min").takeIf { service.bufferAfterMinutes > 0 },
                ProposalChange("Payment", null, service.paymentMode),
                ProposalChange("Places", null, service.capacity.toString()).takeIf { service.capacity > 1 },
                ProposalChange("Needs approval", null, "Yes").takeIf { service.requiresApproval },
                ProposalChange("With", null, resources.joinToString(", ") { it.name }),
            ),
            confirmLabel = "Add service",
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: CreateServiceInput): ActionResult {
        val created = ServiceCommands.create(run.conn, ctx.access, serviceInput(ctx, resources(ctx, run.conn, input), input), run.actor)
        return ActionResult("Added ${created.name} (service id ${created.id}).", listOf(ActionLink("Open services", "services")))
    }
}

@Serializable
data class ArchiveServiceInput(val serviceId: String)

/** Takes a service off the booking page through the services page's own command: kept, deactivated, while bookings use it. */
object ArchiveService : WriteTool<ArchiveServiceInput> {
    override val name = "archive_service"
    override val label = "Preparing to remove a service"
    override val minRole = Role.ADMIN
    override val input = serializer<ArchiveServiceInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes taking a service off the booking page, so it can't be booked any more. Its existing bookings stay as they " +
            "are. Nothing changes until the user confirms."
    override val schema = obj("serviceId" to string("Service id from list_services"))

    override fun propose(ctx: ToolContext, input: ArchiveServiceInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val id = parseUuid(input.serviceId, "serviceId")
        val (service, booked) = ctx.read { conn ->
            val s = ServiceRepository.get(conn, ctx.access.businessId, id) ?: throw Errors.notFound("service")
            s to ServiceRepository.hasBookings(conn, ctx.access.businessId, id)
        }
        return Proposal(
            title = "Remove ${service.name}",
            summary = "Take ${service.name} off the booking page",
            changes = listOf(ProposalChange("Service", service.name, null)),
            warnings = listOfNotNull("Its existing ${ctx.bookings(2).substringAfter(' ')} stay as they are.".takeIf { booked }),
            confirmLabel = "Remove service",
            destructive = true,
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: ArchiveServiceInput): ActionResult {
        val id = parseUuid(input.serviceId, "serviceId")
        val name = ServiceRepository.get(run.conn, ctx.access.businessId, id)?.name ?: throw Errors.notFound("service")
        ServiceCommands.remove(run.conn, ctx.access, id)
        return ActionResult("Took $name off the booking page.", listOf(ActionLink("Open services", "services")))
    }
}
