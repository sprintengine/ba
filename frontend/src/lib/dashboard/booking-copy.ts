/**
 * Human wording for booking history, sources and refunds. Pure functions so
 * they can be tested and reused by the drawer, lists and customer pages.
 */
import type { AuditEvent, Booking, BookingSource } from "@/lib/api/types";
import { bookingSources, history, refunds } from "@/lib/copy/dashboard";
import { formatMoney } from "@/lib/format";
import { isReleasedStatus } from "@/lib/status";

type VFn = (key: "booking" | "customer" | "resource", options?: { title?: boolean }) => string;

const ACTIONS: Record<string, (v: VFn) => string> = {
  "booking.created": (v) => history.actions.created(v("booking", { title: true })),
  "booking.seeded": (v) => history.actions.created(v("booking", { title: true })),
  "booking.updated": () => history.actions.updated,
  "booking.approved": () => history.actions.approved,
  "booking.declined": () => history.actions.declined,
  "booking.cancelled": () => history.actions.cancelled,
  "booking.rescheduled": () => history.actions.moved,
  "booking.completed": () => history.actions.completed,
  "booking.no_show": () => history.actions.noShow,
  "booking.status_changed": () => history.actions.statusChanged,
  "booking.expired": () => history.actions.expired,
  "booking.confirmed": () => history.actions.confirmed,
  "booking.payment_link_sent": () => history.actions.paymentLinkSent,
  "payment.succeeded": () => history.actions.paid,
  "payment.received_in_person": () => history.actions.paidInPerson,
  "payment.failed": () => history.actions.paymentFailed,
  "payment.refunded": () => history.actions.refunded,
  "payment.refunded_late": () => history.actions.refundedLate,
};

/** "booking.cancelled" → "Cancelled"; unknown actions are humanised ("x.some_thing" → "Some thing"). */
export function auditActionLabel(action: string, v: VFn): string {
  const known = ACTIONS[action];
  if (known) return known(v);
  const last = action.split(".").pop() ?? action;
  const words = last.replace(/_/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : action;
}

const ACTOR: Record<string, string> = {
  owner: history.people.owner,
  member: history.people.member,
  system: history.people.system,
  ai: history.people.ai,
  api: history.people.api,
};

export function auditActorLabel(event: Pick<AuditEvent, "actorType" | "actorName">, v: VFn): string {
  if (event.actorName) return event.actorName;
  if (event.actorType === "customer" || event.actorType === "guest") return v("customer", { title: true });
  return ACTOR[event.actorType] ?? history.people.unknown;
}

/** Payments taken, whose `amountCents` is money in rather than a refund. */
const PAYMENTS_IN = new Set(["payment.succeeded", "payment.received_in_person"]);

/** Short extra detail from an audit summary (reason, amount paid or refunded, new time) — or null. */
export function auditDetail(
  event: Pick<AuditEvent, "summary"> & Partial<Pick<AuditEvent, "action">>,
  currency: string,
  formatInstant: (iso: string) => string,
): string | null {
  const s = event.summary;
  const parts: string[] = [];
  const str = (k: string) => (typeof s[k] === "string" && s[k].trim() ? s[k] : null);
  const num = (k: string) => (typeof s[k] === "number" ? s[k] : null);
  const reason = str("reason");
  if (reason) parts.push(history.reason(reason));
  const paidIn = event.action !== undefined && PAYMENTS_IN.has(event.action);
  const paid = paidIn ? num("amountCents") : null;
  if (paid !== null && paid > 0) parts.push(formatMoney(paid, currency));
  const refund = num("refundCents") ?? (paidIn ? null : num("amountCents"));
  if (refund !== null && refund > 0) parts.push(history.refunded(formatMoney(refund, currency)));
  const to = str("start") ?? str("newStart") ?? str("to");
  if (to && /^\d{4}-\d{2}-\d{2}T/.test(to)) parts.push(history.to(formatInstant(to)));
  else if (to && to.includes("@")) parts.push(history.to(to));
  return parts.length ? parts.join(" · ") : null;
}

export const SOURCE_LABEL: Record<BookingSource, string> = bookingSources;

export type RefundChoice = "policy" | "full" | "none";

type RefundMoney = Pick<Booking, "amountPaidCents" | "amountPaidInPersonCents" | "amountRefundedCents">;

/** What an online refund can still return: the money paid online, less refunds. Money taken in person never is. */
export function refundableOnline(b: RefundMoney): number {
  return Math.max(0, b.amountPaidCents - b.amountPaidInPersonCents - b.amountRefundedCents);
}

/** What was paid in person and has to be given back in person, after a space; "" when nothing was. */
export function paidInPersonNote(b: Pick<Booking, "amountPaidInPersonCents" | "currency">): string {
  if (b.amountPaidInPersonCents <= 0) return "";
  return ` ${refunds.paidInPerson(formatMoney(b.amountPaidInPersonCents, b.currency))}`;
}

/**
 * What a staff cancellation will refund, mirroring the backend RefundPolicy:
 * a business cancellation refunds in full under the policy; staff can override
 * with "full" or "none". Only money paid online is refunded.
 */
export function refundPreview(
  booking: RefundMoney & Pick<Booking, "currency">,
  choice: RefundChoice,
): { amountCents: number; text: string } {
  const refundable = refundableOnline(booking);
  const money = formatMoney(refundable, booking.currency);
  const inPerson = paidInPersonNote(booking);
  if (refundable === 0) return { amountCents: 0, text: `${refunds.nothingPaid}${inPerson}` };
  switch (choice) {
    case "policy":
      return {
        amountCents: refundable,
        text: `${refunds.policy(money)}${inPerson}`,
      };
    case "full":
      return {
        amountCents: refundable,
        text: `${refunds.full(money)}${inPerson}`,
      };
    case "none":
      return { amountCents: 0, text: refunds.none(money) };
  }
}

/** Amount still due (for "at venue" / unpaid bookings). */
export function amountDue(
  b: Pick<Booking, "priceCents" | "amountPaidCents" | "amountRefundedCents" | "status">,
) {
  if (isReleasedStatus(b.status)) return 0;
  return Math.max(0, b.priceCents - b.amountPaidCents);
}
