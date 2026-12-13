/**
 * Paid plans (docs/simulation.md, "Paid plans"). With `--payments stripe-checkout`, a share of businesses upgrades to
 * Growing or Busy (`pro` and `business`) through the backend's billing checkout, which the payer pays on Stripe's hosted page. Later, owner
 * bots switch between the two plans or cancel. The customer portal is a Stripe page that is fragile to drive, so those
 * changes are made through Stripe's API directly (with a test key only), standing in for it. The backend hears of every
 * change through Stripe's webhooks, and `plan-sync` checks that its plan follows Stripe's subscription.
 */
import { billingApi } from "@shared/api/billing";
import type { BillingInfo, PaidPlan, Plan } from "@shared/api/types";
import { attempt } from "./http";
import type { Options } from "./options";
import type { ActionScope, Sim } from "./runtime";
import type { SimBusiness } from "./shadow";

/** Each plan's monthly booking limit, as the backend's `Plan` enum has it (docs/specs/pricing.md P1). */
export const PLAN_BOOKING_LIMITS: Record<Plan, number> = { free: 100, pro: 1_000, business: 10_000 };
/** The plans from the lowest up, as Postgres and the backend order them. */
export const PLAN_ORDER: readonly Plan[] = ["free", "pro", "business"];

/** How long the backend may take to follow a change at Stripe (a webhook, then the job that applies it). */
export const PLAN_SYNC_MS = 3 * 60_000;
/** How long a bot waits for the backend to follow a change before it moves on (the checker judges it later). */
const WAIT_MS = 90_000;
const POLL_MS = 3_000;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Whether [key] is a Stripe test key: the simulation refuses anything else. */
export function isStripeTestKey(key: string): boolean {
  return key.startsWith("sk_test_") || key.startsWith("rk_test_");
}

/** The Checkout Session id in a hosted Checkout link (`https://checkout.stripe.com/c/pay/cs_test_…#…`), or null. */
export function checkoutSessionId(url: string): string | null {
  return /\/(cs_(?:test|live)_[A-Za-z0-9]+)/.exec(url)?.[1] ?? null;
}

/**
 * A subscription as the simulation reads it from Stripe. A plan subscription has the plan's price and, when the server
 * bills extra bookings, the metered extra-bookings price as a second item.
 */
export type StripeSubscription = {
  id: string;
  status: string;
  items: { id: string; priceId: string | null }[];
  priceIds: string[];
};

/** Reads Stripe's subscription object. */
export function readSubscription(json: unknown): StripeSubscription {
  const o = json as {
    id: string;
    status: string;
    items?: { data?: { id: string; price?: { id: string } }[] };
  };
  const items = o.items?.data ?? [];
  return {
    id: o.id,
    status: o.status,
    items: items.map((i) => ({ id: i.id, priceId: i.price?.id ?? null })),
    priceIds: items.flatMap((i) => (i.price ? [i.price.id] : [])),
  };
}

/** The item of [sub] that holds the plan's price (not the metered extra bookings), or null. */
export function planItem(sub: StripeSubscription, prices: PlanPrices): string | null {
  return sub.items.find((i) => i.priceId === prices.pro || i.priceId === prices.business)?.id ?? null;
}

export type PlanPrices = Record<PaidPlan, string> & {
  /** The metered price for extra bookings (`STRIPE_PRICE_EXTRA_BOOKINGS`), when the server bills them. */
  extraBookings?: string;
};

/**
 * The plan that Stripe's subscription gives a business, as the backend maps it (`PlanMapping`): Free without one or
 * once it has ended, else the plan of its price. Null when it can't be told (not paid yet, or a price that is neither
 * plan's), and then nothing is checked.
 */
export function planOf(sub: StripeSubscription | null, prices: PlanPrices): Plan | null {
  if (!sub) return "free";
  switch (sub.status) {
    case "canceled":
    case "incomplete_expired":
    case "unpaid":
    case "paused":
      return "free";
    case "active":
    case "trialing":
    case "past_due":
      if (sub.priceIds.includes(prices.business)) return "business";
      if (sub.priceIds.includes(prices.pro)) return "pro";
      return null;
    default:
      return null;
  }
}

/**
 * What is wrong with the business's billing (`GET /billing`) given its Stripe subscription, or null when it matches:
 * the plan that the subscription gives, the subscription's status, and the plan's booking limit. After a move down, the
 * limit may be that of any higher plan it held up to [highest] until the month ends (docs/specs/pricing.md P13).
 */
export function planSyncProblem(
  billing: Pick<BillingInfo, "plan" | "status" | "usage">,
  sub: StripeSubscription | null,
  prices: PlanPrices,
  highest: Plan = billing.plan,
): string | null {
  const expected = planOf(sub, prices);
  const at = sub
    ? `Stripe's subscription ${sub.id} is ${sub.status} on ${sub.priceIds.join(", ")}`
    : "no subscription";
  if (expected !== null && billing.plan !== expected)
    return `the plan is ${billing.plan}, but with ${at} it should be ${expected}`;
  if (sub && expected !== null && billing.status !== sub.status)
    return `the plan's status is ${billing.status}, but ${at}`;
  const limit = PLAN_BOOKING_LIMITS[billing.plan];
  const allowed = PLAN_ORDER.slice(
    PLAN_ORDER.indexOf(billing.plan),
    Math.max(PLAN_ORDER.indexOf(highest), PLAN_ORDER.indexOf(billing.plan)) + 1,
  ).map((p) => PLAN_BOOKING_LIMITS[p]);
  if (!allowed.includes(billing.usage.limit))
    return `the ${billing.plan} plan reports a limit of ${billing.usage.limit} bookings a month, not ${limit}`;
  return null;
}

/** Stripe's API, with a test key only, over plain fetch (form-encoded, as Stripe takes it). */
export class StripeTestApi {
  constructor(private readonly key: string) {
    if (!isStripeTestKey(key))
      throw new Error("SIM_STRIPE_SECRET_KEY must be a Stripe test key (sk_test_ or rk_test_)");
  }

  async request(
    method: "GET" | "POST" | "DELETE",
    path: string,
    form?: Record<string, string>,
  ): Promise<unknown> {
    const response = await fetch(`https://api.stripe.com${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form ? new URLSearchParams(form).toString() : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    const body = (await response.json()) as { error?: { code?: string; message?: string } };
    if (!response.ok)
      throw new Error(
        `Stripe ${method} ${path}: ${response.status} ${body.error?.code ?? ""} ${body.error?.message ?? ""}`,
      );
    return body;
  }

  async subscription(id: string): Promise<StripeSubscription> {
    return readSubscription(await this.request("GET", `/v1/subscriptions/${encodeURIComponent(id)}`));
  }

  /** The subscription that a completed subscription Checkout Session made, or null. */
  async sessionSubscription(sessionId: string): Promise<string | null> {
    const session = (await this.request("GET", `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`)) as {
      subscription?: string | null;
    };
    return session.subscription ?? null;
  }
}

/** Whether a run simulates paid plans, and if not, why. */
export type BillingSetup =
  { on: true; stripe: StripeTestApi; prices: PlanPrices } | { on: false; reason: string };

export function billingSetup(options: Options): BillingSetup {
  if (options.payments !== "stripe-checkout")
    return { on: false, reason: "they need Stripe (`--payments stripe-checkout`)" };
  if (options.paidShare === 0) return { on: false, reason: "`--paid-share` is 0" };
  if (!options.stripeKey)
    return { on: false, reason: "SIM_STRIPE_SECRET_KEY isn't set (plan changes go through Stripe's API)" };
  if (!options.stripePrices)
    return { on: false, reason: "STRIPE_PRICE_PRO and STRIPE_PRICE_BUSINESS aren't set" };
  return { on: true, stripe: new StripeTestApi(options.stripeKey), prices: options.stripePrices };
}

/** What happened to plans in the run, for the report. */
export class PlanCoverage {
  readonly upgrades: string[] = [];
  changes = 0;
  cancellations = 0;
  readonly failures: string[] = [];

  constructor(readonly off: string | null) {}

  summary(): string {
    if (this.off) return `Paid plans: off, because ${this.off}. Every business stayed on Free.`;
    const failed = this.failures.length > 0 ? ` Failed: ${this.failures.join("; ")}.` : "";
    return (
      `Paid plans: ${this.upgrades.length} upgrades through Stripe Checkout` +
      (this.upgrades.length > 0 ? ` (${this.upgrades.join(", ")})` : "") +
      `, ${this.changes} plan changes and ${this.cancellations} cancellations through Stripe's API.${failed}`
    );
  }
}

/** Waits until the business's plan (as its owner reads it) is [plan], or the wait is over. True when it is. */
async function waitForPlan(b: SimBusiness, plan: Plan): Promise<boolean> {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const billing = await attempt(billingApi.get(b.id));
    if (billing.ok && billing.value.plan === plan) return true;
    if (Date.now() + POLL_MS > deadline) return false;
    await pause(POLL_MS);
  }
}

/**
 * At opening, a share of businesses (`--paid-share`) upgrades: the owner starts the billing checkout, the payer pays it
 * with the test card, and the bot waits for the webhook to move the plan. Runs as the owner.
 */
export async function upgrade(sim: Sim, a: ActionScope, b: SimBusiness): Promise<string> {
  const billing = sim.billing;
  if (!billing.on || !a.rng.chance(sim.options.paidShare)) return "free";
  const plan = a.rng.pick(["pro", "business"] as const);
  b.plan.busy++;
  try {
    const checkout = await a.must(
      "billing checkout",
      billingApi.checkout(b.id, {
        plan,
        returnUrl: `${sim.options.appUrl}/dashboard/${b.slug}/settings/billing`,
      }),
    );
    if (!checkout) return "checkout_refused";
    const sessionId = checkoutSessionId(checkout.url);
    const paid = await sim.payer.subscribe(checkout.url);
    // From now on it may hold more bookings than Free allows, even once it is back on Free.
    if (paid === "paid") b.plan.wasPaid = true;
    if (paid !== "paid" || !sessionId) {
      sim.plans.failures.push(
        `${b.key}: the checkout ${sessionId ? "wasn't paid" : "link names no session"}`,
      );
      return "not_paid";
    }
    const subscriptionId = await billing.stripe.sessionSubscription(sessionId);
    if (!subscriptionId) {
      sim.plans.failures.push(`${b.key}: the paid checkout has no subscription`);
      return "no_subscription";
    }
    b.plan.subscriptionId = subscriptionId;
    changed(sim, b, plan);
    sim.plans.upgrades.push(`${b.key} ${plan}`);
    b.plan.synced = await waitForPlan(b, plan);
    return b.plan.synced ? plan : "not_synced";
  } finally {
    b.plan.busy--;
  }
}

/**
 * An owner changes a paid plan, as they would in the customer portal: to the other paid plan, or cancels. The change is
 * made at Stripe directly; the bot then waits for the backend to follow.
 */
export async function changePlan(sim: Sim, a: ActionScope, b: SimBusiness): Promise<string> {
  const billing = sim.billing;
  const id = b.plan.subscriptionId;
  if (!billing.on || !id || b.plan.current === "free") return "skipped";
  b.plan.busy++;
  try {
    const sub = await billing.stripe.subscription(id);
    const item = planItem(sub, billing.prices);
    if (sub.status !== "active" || !item) return `subscription_${sub.status}`;
    let target: Plan;
    if (a.rng.chance(0.3)) {
      await billing.stripe.request("DELETE", `/v1/subscriptions/${encodeURIComponent(id)}`);
      target = "free";
      sim.plans.cancellations++;
    } else {
      target = b.plan.current === "pro" ? "business" : "pro";
      await billing.stripe.request("POST", `/v1/subscriptions/${encodeURIComponent(id)}`, {
        "items[0][id]": item,
        "items[0][price]": billing.prices[target],
        proration_behavior: "none",
      });
      sim.plans.changes++;
    }
    changed(sim, b, target);
    b.plan.synced = await waitForPlan(b, target);
    return b.plan.synced ? (target === "free" ? "cancelled" : `to_${target}`) : "not_synced";
  } finally {
    b.plan.busy--;
  }
}

/** Records a change the bots made at Stripe, in the shadow and in the log (so `check` knows the subscription). */
function changed(sim: Sim, b: SimBusiness, plan: Plan) {
  b.plan.current = plan;
  if (PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(b.plan.highest)) b.plan.highest = plan;
  b.plan.changedAt = Date.now();
  b.plan.synced = false;
  sim.log.write({
    type: "note",
    note: "plan",
    key: b.key,
    id: b.id,
    plan: b.plan.current,
    subscriptionId: b.plan.subscriptionId,
  });
}

/**
 * `plan-sync` for one business, given its billing as just read: once no change is in flight and the last one is
 * [PLAN_SYNC_MS] old, the plan must match Stripe's subscription (Free without one).
 */
export async function checkPlanSync(sim: Sim, b: SimBusiness, billing: BillingInfo, now = Date.now()) {
  const setup = sim.billing;
  if (!setup.on || b.plan.busy > 0 || now - b.plan.changedAt < PLAN_SYNC_MS) return;
  let sub: StripeSubscription | null = null;
  if (b.plan.subscriptionId) {
    try {
      sub = await setup.stripe.subscription(b.plan.subscriptionId);
    } catch (error) {
      // Stripe not answering is not the app's fault: checked again next time.
      process.stderr.write(
        `plan-sync skipped for ${b.key}: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      return;
    }
    // A change began while Stripe was read.
    if (b.plan.busy > 0) return;
  }
  const problem = planSyncProblem(billing, sub, setup.prices, b.plan.highest);
  if (problem) sim.violate("plan-sync", problem, { businessId: b.id }, `${b.id}|${problem}`);
}

/** The plan the bots last saw the backend take on, or null while a change is in flight or not yet followed. */
export function settledPlan(b: SimBusiness): Plan | null {
  return b.plan.busy === 0 && b.plan.synced ? b.plan.current : null;
}
