package ie.bookanything.assistant.tools

import ie.bookanything.ai.JsonSchema.array
import ie.bookanything.ai.JsonSchema.enum
import ie.bookanything.ai.JsonSchema.integer
import ie.bookanything.ai.JsonSchema.nullable
import ie.bookanything.ai.JsonSchema.obj
import ie.bookanything.ai.JsonSchema.string
import ie.bookanything.ai.JsonSchema.stringList
import ie.bookanything.auth.Role
import ie.bookanything.availability.AvailabilityCommands
import ie.bookanything.availability.AvailabilityRuleInput
import ie.bookanything.availability.ValidRule
import ie.bookanything.availability.validateRules
import ie.bookanything.business.AgentChangeKind
import ie.bookanything.http.Errors
import ie.bookanything.http.Validator
import ie.bookanything.http.parseUuid
import ie.bookanything.resources.ResourceCommands
import ie.bookanything.resources.ResourceInput
import ie.bookanything.resources.ResourceRepository
import ie.bookanything.resources.validateResource
import ie.bookanything.services.ServiceCommands
import ie.bookanything.services.ServiceDto
import ie.bookanything.services.ServiceRepository
import ie.bookanything.services.ServiceRequirementInput
import ie.bookanything.services.toInput
import ie.bookanything.team.InvitationInput
import ie.bookanything.team.TeamPolicy
import ie.bookanything.team.TeamRepository
import kotlinx.serialization.Serializable
import kotlinx.serialization.serializer
import java.sql.Connection
import java.util.UUID

/** Weekly hours as the setup tools take them: the open periods of each day given; days left out are closed. */
private val HOURS_SCHEMA = array(
    obj(
        "dayOfWeek" to integer("1 = Monday … 7 = Sunday"),
        "intervals" to array(obj("start" to string("HH:mm"), "end" to string("HH:mm")), "Open periods that day; [] = closed"),
    ),
    "Their weekly hours; days left out are closed",
)

/** [days] as availability rules, checked as the hours editor checks them. */
private fun weeklyRules(days: List<DayHoursInput>): List<ValidRule> {
    if (days.any { it.dayOfWeek !in 1..7 }) throw Errors.field("hours", "Give days 1 (Monday) to 7 (Sunday)")
    if (days.map { it.dayOfWeek }.distinct().size != days.size) throw Errors.field("hours", "Give each day once")
    val v = Validator()
    val rules = validateRules(days.flatMap { d -> d.intervals.map { AvailabilityRuleInput(d.dayOfWeek, it.start, it.end) } }, v)
    v.throwIfInvalid()
    return rules
}

private fun hoursItems(rules: List<ValidRule>): List<ProposalItem> = (1..7).mapNotNull { d ->
    rules.filter { it.dayOfWeek == d }.sortedBy { it.start }.takeIf { it.isNotEmpty() }?.let { day ->
        ProposalItem(ListResources.DAY_NAMES[d - 1], day.joinToString(", ") { "${it.start}–${it.end}" })
    }
}

/** A new resource with its weekly hours, through the resources page's own commands; returns its id. */
private fun createWithHours(ctx: ToolContext, run: Execution, resource: ResourceInput, rules: List<ValidRule>): UUID {
    val id = UUID.fromString(ResourceCommands.create(run.conn, ctx.access, resource, run.actor).id)
    if (rules.isNotEmpty()) AvailabilityCommands.replaceRules(run.conn, ctx.access, id, rules, run.actor)
    return id
}

@Serializable
data class AddStaffInput(val name: String, val description: String?, val hours: List<DayHoursInput>, val serviceIds: List<String>?)

/**
 * A member of staff who can be booked: a person resource with their weekly hours, added to the services they do. They
 * don't sign in (invite_member does that).
 */
object AddStaff : WriteTool<AddStaffInput> {
    override val name = "add_staff"
    override val label = "Preparing a new member of staff"
    override val minRole = Role.ADMIN
    override val input = serializer<AddStaffInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes a new member of staff whom customers can book, with their weekly working hours and the services they do. " +
            "They don't get a sign-in (use invite_member for that). Nothing changes until the user confirms."
    override val schema = obj(
        "name" to string("Their name as customers see it, e.g. Sam"),
        "description" to nullable(string("A line about them for the booking page, or null")),
        "hours" to HOURS_SCHEMA,
        "serviceIds" to nullable(stringList("Ids of the services they do, from list_services, or null for none yet")),
    )

    private fun resourceInput(input: AddStaffInput): ResourceInput {
        val resource = ResourceInput(kind = "person", name = input.name.trim(), description = input.description?.trim()?.ifEmpty { null })
        validateResource(resource).throwIfInvalid()
        return resource
    }

    private fun services(ctx: ToolContext, conn: Connection, input: AddStaffInput): List<ServiceDto> =
        input.serviceIds.orEmpty().distinct().map { raw ->
            ServiceRepository.get(conn, ctx.access.businessId, parseUuid(raw, "serviceIds")) ?: throw Errors.notFound("service")
        }

    override fun propose(ctx: ToolContext, input: AddStaffInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val resource = resourceInput(input)
        val rules = weeklyRules(input.hours)
        val services = ctx.read { conn -> services(ctx, conn, input) }
        return Proposal(
            title = "Add ${resource.name}",
            summary = "${resource.name} can be booked" + if (services.isEmpty()) "" else " for ${services.joinToString(", ") { it.name }}",
            changes = listOfNotNull(
                ProposalChange(ctx.business.vocabulary.resource, null, resource.name),
                ProposalChange("Services", null, services.joinToString(", ") { it.name }).takeIf { services.isNotEmpty() },
            ),
            items = hoursItems(rules),
            warnings = listOfNotNull(
                "No working hours given, so nobody can book them yet.".takeIf { rules.isEmpty() },
                "No services given, so nobody can book them until a service includes them.".takeIf { services.isEmpty() },
            ),
            confirmLabel = "Add",
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: AddStaffInput): ActionResult {
        val services = services(ctx, run.conn, input)
        val id = createWithHours(ctx, run, resourceInput(input), weeklyRules(input.hours))
        val people = ResourceRepository.list(run.conn, ctx.access.businessId).filter { it.kind == "person" }.map { it.id }.toSet()
        services.forEach { addToService(ctx, run, it, id, people) }
        return ActionResult("Added ${input.name.trim()} (resource id $id).", listOf(ActionLink("Open resources", "resources")))
    }

    /**
     * Adds [resourceId] to the pool of [service]'s staff requirement: the first one whose pool holds only [people], or
     * else the first one left empty (by remove_staff). A service with neither gets a new one, and its room and equipment
     * requirements stay as they are.
     */
    private fun addToService(ctx: ToolContext, run: Execution, service: ServiceDto, resourceId: UUID, people: Set<String>) {
        val current = service.toInput()
        val id = resourceId.toString()
        val staff = current.requirements.indexOfFirst { r -> r.resourceIds.isNotEmpty() && r.resourceIds.all { it in people } }
            .takeIf { it >= 0 } ?: current.requirements.indexOfFirst { it.resourceIds.isEmpty() }
        val requirements = if (staff < 0) {
            val sortOrder = (current.requirements.maxOfOrNull { it.sortOrder } ?: -1) + 1
            val label = ctx.business.vocabulary.resource
            current.requirements + ServiceRequirementInput(label = label, resourceIds = listOf(id), sortOrder = sortOrder)
        } else {
            current.requirements.mapIndexed { i, r -> if (i == staff) r.copy(resourceIds = (r.resourceIds + id).distinct()) else r }
        }
        ServiceCommands.update(run.conn, ctx.access, UUID.fromString(service.id), current.copy(requirements = requirements), run.actor)
    }
}

@Serializable
data class RemoveStaffInput(val resourceId: String)

/** Takes a member of staff off the booking page through the resources page's own command; their bookings stay. */
object RemoveStaff : WriteTool<RemoveStaffInput> {
    override val name = "remove_staff"
    override val label = "Preparing to remove a member of staff"
    override val minRole = Role.ADMIN
    override val input = serializer<RemoveStaffInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes taking a member of staff off the booking page, so customers can't book them any more. Their existing " +
            "bookings stay as they are. Nothing changes until the user confirms."
    override val schema = obj("resourceId" to string("Their resource id, from list_resources"))

    override fun propose(ctx: ToolContext, input: RemoveStaffInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val id = parseUuid(input.resourceId, "resourceId")
        val (person, stranded) = ctx.read { conn ->
            val r = ResourceRepository.get(conn, ctx.access.businessId, id)?.takeIf { it.kind == "person" }
                ?: throw Errors.notFound("member of staff")
            // Services that only they can do: nobody could book those afterwards.
            r to ServiceRepository.list(conn, ctx.access.businessId).filter { s ->
                s.isActive && s.requirements.any { it.resourceIds == listOf(r.id) }
            }
        }
        return Proposal(
            title = "Remove ${person.name}",
            summary = "Take ${person.name} off the booking page",
            changes = listOf(ProposalChange(ctx.business.vocabulary.resource, person.name, null)),
            items = stranded.map { ProposalItem(it.name, "Nobody else does it, so it can't be booked afterwards") },
            warnings = listOf("Their existing bookings stay as they are."),
            confirmLabel = "Remove",
            destructive = true,
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: RemoveStaffInput): ActionResult {
        val id = parseUuid(input.resourceId, "resourceId")
        val person = ResourceRepository.get(run.conn, ctx.access.businessId, id)?.takeIf { it.kind == "person" }
            ?: throw Errors.notFound("member of staff")
        ResourceCommands.remove(run.conn, ctx.access, id)
        return ActionResult("Took ${person.name} off the booking page.", listOf(ActionLink("Open resources", "resources")))
    }
}

@Serializable
data class CreateResourceInput(
    val name: String,
    val kind: String,
    val capacity: Int?,
    val description: String?,
    val hours: List<DayHoursInput>,
)

/** A room or a piece of equipment that services need, with the hours it can be used, through the resources page's commands. */
object CreateResource : WriteTool<CreateResourceInput> {
    override val name = "create_resource"
    override val label = "Preparing a new room or equipment"
    override val minRole = Role.ADMIN
    override val input = serializer<CreateResourceInput>()
    override val changeKind = AgentChangeKind.SETTINGS
    override val setup = true
    override val description =
        "Proposes a room or a piece of equipment that services need (give its id to create_service), with the weekly hours " +
            "it can be booked. For a person, use add_staff. Nothing changes until the user confirms."
    override val schema = obj(
        "name" to string("Its name, e.g. Treatment room 1"),
        "kind" to enum(listOf("space", "equipment"), "space (a room) or equipment"),
        "capacity" to nullable(integer("How many people it holds at once, or null for 1")),
        "description" to nullable(string("A short line, or null")),
        "hours" to HOURS_SCHEMA,
    )

    private fun resourceInput(input: CreateResourceInput): ResourceInput {
        if (input.kind !in
            setOf("space", "equipment")
        ) {
            throw Errors.field("kind", "Must be space or equipment (use add_staff for a person)")
        }
        val resource = ResourceInput(
            kind = input.kind, name = input.name.trim(), description = input.description?.trim()?.ifEmpty { null },
            capacity = input.capacity ?: 1,
        )
        validateResource(resource).throwIfInvalid()
        return resource
    }

    override fun propose(ctx: ToolContext, input: CreateResourceInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val resource = resourceInput(input)
        val rules = weeklyRules(input.hours)
        return Proposal(
            title = "Add ${resource.name}",
            summary = "A new ${if (resource.kind == "space") "room" else "piece of equipment"}: ${resource.name}",
            changes = listOfNotNull(
                ProposalChange(if (resource.kind == "space") "Room" else "Equipment", null, resource.name),
                ProposalChange("Capacity", null, resource.capacity.toString()).takeIf { resource.capacity > 1 },
            ),
            items = hoursItems(rules),
            warnings = listOfNotNull("No hours given, so services that need it can't be booked yet.".takeIf { rules.isEmpty() }),
            confirmLabel = "Add",
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: CreateResourceInput): ActionResult {
        val id = createWithHours(ctx, run, resourceInput(input), weeklyRules(input.hours))
        return ActionResult("Added ${input.name.trim()} (resource id $id).", listOf(ActionLink("Open resources", "resources")))
    }
}

@Serializable
data class InviteMemberInput(val email: String, val role: String, val resourceId: String?)

/**
 * Invites someone by email to sign in to the business, through the team page's own command. It gives a person access
 * to the business and its customers, so it is not a setup change: it always follows the normal approval rules.
 */
object InviteMember : WriteTool<InviteMemberInput> {
    override val name = "invite_member"
    override val label = "Preparing an invitation"
    override val minRole = Role.ADMIN
    override val input = serializer<InviteMemberInput>()
    override val changeKind = AgentChangeKind.SETTINGS

    // It gives a person access to the business and its customers, so it is never approved automatically.
    override val alwaysNeedsApproval = true
    override val description =
        "Proposes inviting someone by email to sign in to the business, as owner, admin or staff (staff see only their own " +
            "calendar). Give resourceId to link them to their own calendar. They get an email once it goes ahead. Nothing " +
            "changes until the user confirms."
    override val schema = obj(
        "email" to string("Their email address"),
        "role" to enum(Role.VALUES, "owner, admin or staff"),
        "resourceId" to nullable(string("Their own calendar (a person from list_resources), or null")),
    )

    private class Checked(val email: String, val role: Role, val resourceId: UUID?)

    private fun check(ctx: ToolContext, input: InviteMemberInput): Checked {
        val v = Validator()
        val email = v.email(input.email, "email", required = true)?.lowercase()
        val role = v.oneOf(input.role, "role", Role.VALUES) { Role.parse(it) }
        val resourceId = v.uuid(input.resourceId, "resourceId")
        v.throwIfInvalid()
        TeamPolicy.requireMayInvite(ctx.access.role, role!!)
        return Checked(email!!, role, resourceId)
    }

    override fun propose(ctx: ToolContext, input: InviteMemberInput): Proposal {
        ctx.access.requireRole(Role.ADMIN)
        val c = check(ctx, input)
        val calendar = ctx.read { conn ->
            if (TeamRepository.hasMemberOrInvitation(conn, ctx.access.businessId, c.email)) {
                throw Errors.conflict("${c.email} is already on the team or has been invited.")
            }
            c.resourceId?.let { ResourceRepository.get(conn, ctx.access.businessId, it) ?: throw Errors.notFound("staff member or room") }
        }
        return Proposal(
            title = "Invite ${c.email}",
            summary = "Invite ${c.email} as ${c.role.value}",
            changes = listOfNotNull(
                ProposalChange("Invite", null, c.email),
                ProposalChange("Role", null, c.role.value),
                calendar?.let { ProposalChange("Calendar", null, it.name) },
            ),
            warnings = listOf("They get an email with a link to sign in, and can then see the business as a ${c.role.value}."),
            confirmLabel = "Send invitation",
        )
    }

    override fun execute(ctx: ToolContext, run: Execution, input: InviteMemberInput): ActionResult {
        val c = check(ctx, input)
        ctx.team.invite(run.conn, ctx.access, InvitationInput(c.email, c.role.value, c.resourceId?.toString()))
        return ActionResult("Invited ${c.email} as ${c.role.value}.", listOf(ActionLink("Open team", "team")))
    }
}
