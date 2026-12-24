/** Customer-facing booking copy that depends on policy and payment. Pure. */
import type { CustomerBooking, PaymentMode, Policies, PublicService } from "@/lib/api/types";
import { formatDate, formatMoney, formatRelativeDay, formatTime } from "@/lib/format";
import {
  bookingSummary,
  cancelBooking,
  cancellationRules as rules,
  extrasStep,
  manageBooking,
  reviewStep,
} from "@/lib/copy/booking";
import type { Quote } from "./quote";

export function cancellationSummary(policies: Policies, mode: PaymentMode, businessName: string): string {
  if (!policies.allowCustomerCancel) {
    return rules.notOnline(businessName);
  }
  const h = policies.cancellationNoticeHours;
  const window = h === 0 ? rules.anyTime : rules.upTo(formatHours(h));
  const paid = mode === "full" || mode === "deposit";
  if (!paid) return rules.free(window);
  const full = rules.fullRefund(window);
  return h === 0 ? full : `${full} ${lateRefund(policies.lateCancellationRefundPercent)}`;
}

function lateRefund(percent: number): string {
  if (percent >= 100) return rules.laterFull;
  if (percent <= 0) return rules.laterNone;
  return rules.laterPart(percent);
}

function formatHours(h: number): string {
  if (h % 24 === 0 && h >= 48) return rules.days(h / 24);
  return rules.hours(h);
}

/**
 * What cancelling now would refund, in words (from the booking's server-side refund preview). Only money paid online
 * comes back online; money paid in person is for the business to settle.
 */
export function refundCopy(
  booking: Pick<
    CustomerBooking,
    | "amountPaidCents"
    | "amountPaidInPersonCents"
    | "amountRefundedCents"
    | "currency"
    | "paymentStatus"
    | "refundPreview"
  >,
): string {
  const money = (c: number) => formatMoney(c, booking.currency);
  const inPerson =
    booking.amountPaidInPersonCents > 0
      ? ` ${cancelBooking.paidInPerson(money(booking.amountPaidInPersonCents))}`
      : "";
  return onlineRefundCopy(booking, money) + inPerson;
}

function onlineRefundCopy(booking: Parameters<typeof refundCopy>[0], money: (c: number) => string): string {
  const paid = booking.amountPaidCents - booking.amountPaidInPersonCents - booking.amountRefundedCents;
  if (paid <= 0) {
    return booking.paymentStatus === "pending" ? cancelBooking.notPaidYet : cancelBooking.nothingOnline;
  }
  const preview = booking.refundPreview;
  const refund = preview?.amountCents ?? 0;
  if (refund >= paid) return cancelBooking.fullRefund(money(paid));
  const reason = asSentence(preview?.reason ?? "");
  if (refund > 0) return cancelBooking.partRefund(money(refund), money(paid - refund)) + reason;
  const none = booking.amountRefundedCents > 0 ? cancelBooking.noFurtherRefund : cancelBooking.noRefund;
  return none(money(paid)) + reason;
}

/** The server's reason as a sentence of its own after ours ("" when there is none). */
function asSentence(reason: string) {
  const text = reason.trim().replace(/[.\s]+$/, "");
  return text ? ` ${text}.` : "";
}

/** A hold countdown: 1_445_000 ms → "24:05". */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "later today at 14:00", "tomorrow at 09:30" or "on Friday 9 October" (business timezone). */
export function seeYouWhen(start: string, timeZone: string): string {
  const rel = formatRelativeDay(start, timeZone);
  if (rel === "Today") return manageBooking.laterToday(formatTime(start, timeZone));
  if (rel === "Tomorrow") return manageBooking.tomorrow(formatTime(start, timeZone));
  return manageBooking.onDate(formatDate(start, timeZone, "long"));
}

/** The extras step's subtitle for a service with options and/or add-ons. */
export function extrasStepDescription(service: {
  options: readonly unknown[];
  addons: readonly unknown[];
}): string {
  if (service.options.length > 0 && service.addons.length > 0) return extrasStep.optionAndExtras;
  if (service.options.length > 0) return extrasStep.option;
  return extrasStep.extras;
}

/** "+353 1 555 0101 or hello@lumen.ie": how to reach the business directly ("" when neither is set). */
export function contactLine(business: { contactPhone: string | null; contactEmail: string | null }): string {
  return [business.contactPhone, business.contactEmail].filter(Boolean).join(" or ");
}

/** How paying works for this quote ("You pay online when you book."); null when it is free. */
export function paymentModeCopy(
  q: Pick<Quote, "mode" | "dueNowCents" | "dueLaterCents">,
  currency: string,
  locale: string,
): string | null {
  switch (q.mode) {
    case "free":
      return null;
    case "full":
      return bookingSummary.paidInFull;
    case "deposit":
      return bookingSummary.deposit(
        formatMoney(q.dueNowCents, currency, { locale }),
        formatMoney(q.dueLaterCents, currency, { locale }),
      );
    case "at_venue":
      return bookingSummary.inPerson;
  }
}

/** The review step's button: pay (the amount due now), send a request, or confirm. */
export function submitLabel(
  service: Pick<PublicService, "requiresApproval">,
  q: Pick<Quote, "mode" | "dueNowCents" | "totalCents">,
  currency: string,
  locale: string,
  bookingNoun: string,
): string {
  if (q.mode === "full" || q.mode === "deposit")
    return reviewStep.continueToPayment(formatMoney(q.dueNowCents, currency, { locale }));
  if (service.requiresApproval) return reviewStep.sendRequest;
  if (q.mode === "at_venue" && q.totalCents > 0)
    return reviewStep.confirmInPerson(bookingNoun, formatMoney(q.totalCents, currency, { locale }));
  return reviewStep.confirm(bookingNoun);
}
