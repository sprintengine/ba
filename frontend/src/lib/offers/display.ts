/** Copy and small helpers for showing deals (dashboard and public). Pure; tested in display.test.ts. */
import type { Offer, OfferKind } from "@/lib/api/types";
import { offersPage, publicOffers, weekdayNames } from "@/lib/copy/services";
import { DEFAULT_LOCALE, formatMoney } from "@/lib/format";

/** ISO weekdays, Monday first (matches `OfferSchedule.daysOfWeek`). */
export const WEEKDAYS = [
  { value: 1, ...weekdayNames[0] },
  { value: 2, ...weekdayNames[1] },
  { value: 3, ...weekdayNames[2] },
  { value: 4, ...weekdayNames[3] },
  { value: 5, ...weekdayNames[4] },
  { value: 6, ...weekdayNames[5] },
  { value: 7, ...weekdayNames[6] },
] as const;

export const OFFER_KIND_LABEL: Record<OfferKind, string> = {
  off_peak: offersPage.kinds.offPeak,
  last_minute: offersPage.kinds.lastMinute,
  always: offersPage.kinds.always,
};

export type OfferState = "active" | "paused" | "scheduled" | "ended" | "limit_reached";

/** Status text and badge tone (text always says it; colour is only a hint). */
export const OFFER_STATE: Record<
  OfferState,
  { label: string; tone: "success" | "neutral" | "info" | "warning" }
> = {
  active: { label: offersPage.states.active, tone: "success" },
  paused: { label: offersPage.states.paused, tone: "neutral" },
  scheduled: { label: offersPage.states.scheduled, tone: "info" },
  ended: { label: offersPage.states.ended, tone: "neutral" },
  limit_reached: { label: offersPage.states.limitReached, tone: "warning" },
};

/** Whether a deal applies today (`today` in the business timezone). Paused wins over everything else. */
export function offerState(
  offer: Pick<Offer, "status" | "validFrom" | "validUntil" | "redemptions" | "maxRedemptions">,
  today: string,
): OfferState {
  if (offer.status === "paused") return "paused";
  if (offer.validUntil && offer.validUntil < today) return "ended";
  if (offer.maxRedemptions !== null && offer.redemptions >= offer.maxRedemptions) return "limit_reached";
  if (offer.validFrom && offer.validFrom > today) return "scheduled";
  return "active";
}

/** "3 used" or "3 of 50 used". */
export function redemptionsText(redemptions: number, max: number | null): string {
  return max === null
    ? offersPage.used(String(redemptions))
    : offersPage.usedOf(String(redemptions), max.toLocaleString(DEFAULT_LOCALE));
}

/** Accessible text for a struck-through price: "was €50, now €40". */
export function wasNowText(
  originalCents: number,
  priceCents: number,
  currency: string,
  locale?: string,
): string {
  const now = priceCents === 0 ? publicOffers.free : formatMoney(priceCents, currency, { locale });
  return publicOffers.wasNow(formatMoney(originalCents, currency, { locale }), now);
}
