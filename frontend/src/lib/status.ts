/**
 * Human labels and colour tones for booking and payment statuses. Use
 * <BookingStatusBadge>/<PaymentStatusBadge> in UI; use these maps for filters,
 * selects and copy.
 */
import type { BookingStatus, PaymentStatus } from "@/lib/api/types";
import { bookingStatus, paymentStatus } from "@/lib/copy/dashboard";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

type StatusMeta = { label: string; tone: Tone; description: string };

export const BOOKING_STATUS: Record<BookingStatus, StatusMeta> = {
  held: { ...bookingStatus.held, tone: "warning" },
  pending_approval: { ...bookingStatus.pendingApproval, tone: "warning" },
  confirmed: { ...bookingStatus.confirmed, tone: "success" },
  completed: { ...bookingStatus.completed, tone: "neutral" },
  cancelled: { ...bookingStatus.cancelled, tone: "danger" },
  no_show: { ...bookingStatus.noShow, tone: "danger" },
  expired: { ...bookingStatus.expired, tone: "neutral" },
};

export const PAYMENT_STATUS: Record<PaymentStatus, StatusMeta> = {
  not_required: { ...paymentStatus.notRequired, tone: "neutral" },
  pending: { ...paymentStatus.pending, tone: "warning" },
  paid: { ...paymentStatus.paid, tone: "success" },
  partially_refunded: { ...paymentStatus.partiallyRefunded, tone: "info" },
  refunded: { ...paymentStatus.refunded, tone: "neutral" },
  failed: { ...paymentStatus.failed, tone: "danger" },
  pay_at_venue: { ...paymentStatus.payAtVenue, tone: "neutral" },
};

/** Statuses that occupy the calendar (allocations active): the booking is still to happen or be decided. */
export const BLOCKING_STATUSES: readonly BookingStatus[] = ["held", "pending_approval", "confirmed"];

/** Held for payment, awaiting approval or confirmed: the time is taken for this booking. */
export function isBlockingStatus(status: BookingStatus): boolean {
  return BLOCKING_STATUSES.includes(status);
}

/** Cancelled or expired: the time was released without the appointment taking place. */
export function isReleasedStatus(status: BookingStatus): boolean {
  return status === "cancelled" || status === "expired";
}

export const BOOKING_STATUS_OPTIONS = (Object.keys(BOOKING_STATUS) as BookingStatus[]).map((value) => ({
  value,
  label: BOOKING_STATUS[value].label,
}));
