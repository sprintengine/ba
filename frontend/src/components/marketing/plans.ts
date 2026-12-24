/**
 * The numbers behind the plans on the pricing page; their words are in lib/copy/marketing.ts. You pay for bookings, not
 * people. Each plan is per business, with unlimited staff and
 * unlimited appointment types, Free included. Built-in AI is a paid add-on sold as monthly credits; connecting the
 * owner's own assistant is on every plan.
 */
import { planTable, planWords } from "@/lib/copy/marketing";

export type PlanKey = "free" | "pro" | "business";

export type Plan = {
  key: PlanKey;
  name: string;
  /** Monthly price per business in euro. */
  price: number;
  tagline: string;
  /** One-line summary for compact plan cards. */
  summary: string;
  cta: { label: string; href: string };
  highlight?: boolean;
  /** The label on a highlighted card. */
  badge?: string;
  intro?: string;
  features: string[];
};

/** Bookings a month on each plan. */
const LIMITS = { free: "100", pro: "1,000", business: "10,000" };
export const FREE_BOOKINGS = LIMITS.free;

/** What each text reminder costs. */
const TEXT_PRICE = "9c";

const { free, growing, busy } = planWords;

export const PLANS: Plan[] = [
  {
    key: "free",
    name: free.name,
    price: 0,
    tagline: free.tagline,
    summary: planWords.bookingsAMonth(LIMITS.free),
    cta: { label: free.action, href: "/sign-up" },
    highlight: true,
    badge: free.badge,
    features: free.features(LIMITS.free, TEXT_PRICE),
  },
  {
    key: "pro",
    name: growing.name,
    price: 19,
    tagline: growing.tagline,
    summary: planWords.bookingsAMonth(LIMITS.pro),
    cta: { label: growing.action, href: "/sign-up" },
    intro: growing.intro,
    features: growing.features(LIMITS.pro),
  },
  {
    key: "business",
    name: busy.name,
    price: 99,
    tagline: busy.tagline,
    summary: planWords.bookingsAMonth(LIMITS.business),
    cta: { label: busy.action, href: "/sign-up" },
    intro: busy.intro,
    features: busy.features(LIMITS.business),
  },
];

/** The price of the first paid plan, such as "€19". */
export const NEXT_PRICE = `€${String(PLANS.find((plan) => plan.key === "pro")?.price ?? 0)}`;

/** What bookings past a paid plan's limit cost (pricing.md P9). Free refuses them instead (P6). */
export const EXTRA_BOOKINGS = planWords.extraBookings("€2");

export type ComparisonValue = boolean | string;
export type ComparisonRow = {
  label: string;
  values: [ComparisonValue, ComparisonValue, ComparisonValue];
  hint?: string;
};
export type ComparisonGroup = { title: string; rows: ComparisonRow[] };

const t = planTable;
const ALL: ComparisonRow["values"] = [true, true, true];
const same = (value: string): ComparisonRow["values"] => [value, value, value];
const UNLIMITED = same(t.unlimited);

export const PLAN_COMPARISON: ComparisonGroup[] = [
  {
    title: t.bookings.title,
    rows: [
      {
        label: t.bookings.perMonth,
        values: [LIMITS.free, LIMITS.pro, LIMITS.business],
        hint: t.bookings.perMonthHint(EXTRA_BOOKINGS),
      },
      { label: t.bookings.staff, values: UNLIMITED },
      { label: t.bookings.services, values: UNLIMITED },
      { label: t.bookings.whoDoesWhat, values: ALL },
      { label: t.bookings.rooms, values: UNLIMITED },
      { label: t.bookings.noDoubles, values: ALL },
      { label: t.bookings.groups, values: ALL },
    ],
  },
  {
    title: t.page.title,
    rows: [
      { label: t.page.branding, values: ALL },
      { label: t.page.noAccount, values: ALL },
      { label: t.page.ownSite, values: ALL },
      { label: t.page.noBadge, values: [false, true, true] },
      { label: t.page.ownAddress, values: [false, t.comingSoon, t.comingSoon] },
    ],
  },
  {
    title: t.payments.title,
    rows: [
      { label: t.payments.cut, values: same("0%"), hint: t.payments.cutHint },
      { label: t.payments.ways, values: ALL },
      { label: t.payments.refunds, values: ALL },
    ],
  },
  {
    title: t.messages.title,
    rows: [
      { label: t.messages.emails, values: ALL },
      { label: t.messages.texts, values: same(t.each(TEXT_PRICE)), hint: t.messages.textsHint },
    ],
  },
  {
    title: t.ai.title,
    rows: [
      { label: t.ai.connect, values: ALL },
      { label: t.ai.customers, values: ALL },
      { label: t.ai.setup, values: ALL },
      { label: t.ai.builtIn, values: same(t.extraCost), hint: t.ai.builtInHint },
    ],
  },
  {
    title: t.support.title,
    rows: [
      { label: t.support.email, values: ALL },
      { label: t.support.first, values: [false, false, true] },
      { label: t.support.setup, values: [false, false, true] },
    ],
  },
];

/**
 * Worked example on the pricing page. Illustrative assumptions for typical
 * pricing models; not quotes from any provider.
 */
export const WORKED_EXAMPLE = {
  teamSize: 3,
  monthlyBookingsEur: 8000,
  perSeatEur: 15,
  commissionLowPct: 2,
  commissionHighPct: 5,
  proPlanEur: PLANS.find((plan) => plan.key === "pro")?.price ?? 0,
};

export function workedExampleCosts(e = WORKED_EXAMPLE) {
  const perSeat = e.teamSize * e.perSeatEur;
  const commissionLow = (e.monthlyBookingsEur * e.commissionLowPct) / 100;
  const commissionHigh = (e.monthlyBookingsEur * e.commissionHighPct) / 100;
  return {
    perSeat: { month: perSeat, year: perSeat * 12 },
    commission: { month: [commissionLow, commissionHigh], year: [commissionLow * 12, commissionHigh * 12] },
    bookanything: { month: e.proPlanEur, year: e.proPlanEur * 12 },
  } as const;
}
