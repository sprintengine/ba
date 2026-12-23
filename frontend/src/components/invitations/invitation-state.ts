/** What the invitation page shows, derived from the acceptance's outcome. Pure. */
import { errorMessage, isApiError } from "@/lib/api/client";
import type { AcceptedInvitation, Membership } from "@/lib/api/types";
import { invitation } from "@/lib/copy/account";
import { dashboardHref } from "@/components/shells/dashboard-nav";

/**
 * The business the invitation was for, now or already (when signing in accepted it first) among the memberships.
 * Null if it isn't listed (a suspended business).
 */
export function joinedMembership(accepted: AcceptedInvitation): Membership | null {
  return accepted.memberships.find((m) => m.businessId === accepted.joinedBusinessId) ?? null;
}

/** Where to go after joining: the business's dashboard, or the dashboard chooser when it isn't known. */
export function joinedHref(slug: string | null): string {
  return slug ? dashboardHref(slug) : "/dashboard";
}

export type InvitationErrorView = {
  title: string;
  body: string;
  /** The way out: the dashboard (already a member) or the user's bookings. */
  next: "dashboard" | "bookings";
  /** Offer signing in with another account (the invitation may be for a different email). */
  offerOtherAccount: boolean;
};

/**
 * Why accepting failed, in the user's terms. `hasAccess`: the user is a member of some business;
 * `email`: the signed-in email, when known.
 */
export function invitationErrorView(
  error: unknown,
  { hasAccess, email }: { hasAccess: boolean; email: string | null },
): InvitationErrorView {
  const code = isApiError(error) ? error.code : null;
  const fallback: InvitationErrorView = {
    title: invitation.failed,
    body: errorMessage(error),
    next: hasAccess ? "dashboard" : "bookings",
    offerOtherAccount: !hasAccess,
  };
  if (code === "CONFLICT") {
    return { ...fallback, title: invitation.already, next: "dashboard", offerOtherAccount: false };
  }
  // Invitations don't expire: a link that worked once still answers the account that joined through it.
  if (isApiError(error) && error.isNotFound) {
    return {
      ...fallback,
      title: invitation.notWorking,
      body: hasAccess ? invitation.notWorkingMember : invitation.notWorkingNew(email ?? invitation.yourEmail),
    };
  }
  if (code === "PLAN_LIMIT_REACHED") return { ...fallback, title: invitation.full };
  return fallback;
}
