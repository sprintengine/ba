package ie.bookanything.team

import ie.bookanything.auth.Role
import ie.bookanything.http.Errors

/** The rules for changing a team; pure, so the dashboard routes and the Clerk webhook apply the same ones. */
object TeamPolicy {
    /** Only owners may grant the owner role. */
    fun requireMayInvite(actorRole: Role, role: Role) {
        if (role == Role.OWNER && actorRole != Role.OWNER) throw Errors.forbidden("Only an owner can invite another owner.")
    }

    /** Only owners may change an owner's role or make someone an owner. */
    fun requireMayChangeRole(actorRole: Role, from: Role, to: Role) {
        if (actorRole != Role.OWNER && (from == Role.OWNER || to == Role.OWNER)) {
            throw Errors.forbidden("Only an owner can change an owner's role.")
        }
    }

    fun requireMayRemove(actorRole: Role, member: Role) {
        if (member == Role.OWNER && actorRole != Role.OWNER) throw Errors.forbidden("Only an owner can remove an owner.")
    }

    /** Whether [member] is the business's only active owner (so it cannot lose them). */
    fun isLastOwner(member: MemberRow, activeOwners: Long): Boolean =
        member.role == Role.OWNER && member.status == "active" && activeOwners <= 1
}
