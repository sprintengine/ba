/** What the guest "manage your booking" page says, from the booking's status and how the visitor arrived. */
import type { ManagedBooking } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { manageBooking as copy } from "@/lib/copy/booking";
import { seeYouWhen } from "./copy";

/** How the visitor reached the page: straight after booking, back from checkout, or neither. */
export type ManageContext = "booked" | "paid" | "payment_cancelled" | null;

/**
 * How long a page back from Checkout keeps reading a held booking for the payment's confirmation before saying it is
 * taking longer than usual (the confirmation still comes by email).
 */
export const CONFIRM_POLL_LIMIT_MS = 60_000;

/** The Checkout Session the visitor came back from (`session_id`, which Stripe fills in), to confirm it straight away. */
export function checkoutSessionFrom(params: URLSearchParams): string | null {
  const id = params.get("session_id");
  return id?.startsWith("cs_") ? id : null;
}

export function manageContextFrom(params: URLSearchParams): ManageContext {
  if (params.get("payment") === "succeeded") return "paid";
  if (params.get("payment") === "cancelled") return "payment_cancelled";
  if (params.get("booked") === "1") return "booked";
  return null;
}

export type ManageHero =
  | { kind: "confirmed"; title: string; tone: "success" }
  | { kind: "pending_approval"; title: string; tone: "info" }
  | { kind: "confirming_payment"; title: string; tone: "info" }
  | { kind: "still_confirming"; title: string; tone: "info" }
  | { kind: "awaiting_payment"; title: string; tone: "warning" }
  | { kind: "cancelled" | "expired" | "past"; title: string; tone: "neutral" }
  | { kind: "none" };

/**
 * The page's headline (title and tone) for this booking; `none` on a plain revisit of a confirmed booking.
 * `confirmingTooLong`: back from Checkout, the payment hasn't been confirmed within [CONFIRM_POLL_LIMIT_MS].
 */
export function manageHero(
  booking: Pick<ManagedBooking, "status">,
  context: ManageContext,
  holdRemainingMs: number | null,
  confirmingTooLong = false,
): ManageHero {
  switch (booking.status) {
    case "confirmed":
      return confirmedHero(context);
    case "pending_approval":
      return {
        kind: "pending_approval",
        title: context === "paid" ? copy.requestedAndPaid : copy.requested,
        tone: "info",
      };
    case "held":
      return heldHero(context, holdRemainingMs, confirmingTooLong);
    case "cancelled":
      return { kind: "cancelled", title: copy.cancelled, tone: "neutral" };
    case "expired":
      return { kind: "expired", title: copy.notPaidInTime, tone: "neutral" };
    case "completed":
    case "no_show":
      return { kind: "past", title: copy.past, tone: "neutral" };
  }
}

function confirmedHero(context: ManageContext): ManageHero {
  if (context === "booked") return { kind: "confirmed", title: copy.booked, tone: "success" };
  if (context === "paid") return { kind: "confirmed", title: copy.bookedAndPaid, tone: "success" };
  return { kind: "none" };
}

function heldHero(
  context: ManageContext,
  holdRemainingMs: number | null,
  confirmingTooLong: boolean,
): ManageHero {
  if (context === "paid" && confirmingTooLong)
    return { kind: "still_confirming", title: copy.stillChecking, tone: "info" };
  if (context === "paid") return { kind: "confirming_payment", title: copy.checkingPayment, tone: "info" };
  if (holdRemainingMs === 0) return { kind: "expired", title: copy.timeToPayOver, tone: "neutral" };
  return {
    kind: "awaiting_payment",
    title: context === "payment_cancelled" ? copy.notPaid : copy.payToFinish,
    tone: "warning",
  };
}

/**
 * The hero's line under the title, for every kind but `awaiting_payment` (which shows a live countdown) and
 * `none`. `knowsBusiness` is false while the business's public profile hasn't loaded.
 */
export function manageHeroText(
  kind: Exclude<ManageHero["kind"], "awaiting_payment" | "none">,
  b: Pick<
    ManagedBooking,
    "customer" | "start" | "timezone" | "business" | "amountRefundedCents" | "currency"
  >,
  opts: { noun: string; knowsBusiness: boolean },
): string | null {
  const email = b.customer.email;
  switch (kind) {
    case "confirmed":
      return [email ? copy.bookedBody(email) : null, copy.seeYou(seeYouWhen(b.start, b.timezone))]
        .filter(Boolean)
        .join(" ");
    case "pending_approval":
      return copy.requestedBody(b.business.name, email ?? copy.you);
    case "confirming_payment":
      return copy.checkingPaymentBody;
    case "still_confirming":
      return copy.stillCheckingBody(email ?? copy.you);
    case "cancelled":
      return b.amountRefundedCents > 0
        ? copy.refunded(formatMoney(b.amountRefundedCents, b.currency))
        : copy.cancelledBody(opts.noun);
    case "expired":
      return copy.notPaidInTimeBody;
    case "past":
      return opts.knowsBusiness ? copy.pastBody(b.business.name) : null;
  }
}
