import { describe, expect, it } from "vitest";
import {
  billingSetup,
  checkoutSessionId,
  isStripeTestKey,
  PlanCoverage,
  planOf,
  planItem,
  planSyncProblem,
  readSubscription,
  StripeTestApi,
  type StripeSubscription,
} from "../src/billing";
import { parseOptions } from "../src/options";

const prices = { pro: "price_pro", business: "price_business" };

const sub = (status: string, price = "price_pro"): StripeSubscription => ({
  id: "sub_1",
  status,
  items: [{ id: "si_1", priceId: price }],
  priceIds: [price],
});

const LIMITS = { free: 100, pro: 1000, business: 10000 } as const;

const billing = (plan: "free" | "pro" | "business", status = "active", limit: number = LIMITS[plan]) => ({
  plan,
  status,
  usage: { bookingsThisMonth: 12, limit, extraBookings: 0, extraCents: 0, betterPlan: null },
});

describe("Stripe's answers", () => {
  it("takes test keys only", () => {
    expect(isStripeTestKey("sk_test_abc")).toBe(true);
    expect(isStripeTestKey("rk_test_abc")).toBe(true);
    expect(isStripeTestKey("sk_live_abc")).toBe(false);
    expect(isStripeTestKey("rk_live_abc")).toBe(false);
    expect(() => new StripeTestApi("sk_live_abc")).toThrow(/test key/);
  });

  it("finds the session in a hosted Checkout link", () => {
    expect(checkoutSessionId("https://checkout.stripe.com/c/pay/cs_test_a1B2c3#fragment")).toBe(
      "cs_test_a1B2c3",
    );
    expect(checkoutSessionId("https://checkout.stripe.com/g/pay/cs_test_Zz9?x=1")).toBe("cs_test_Zz9");
    expect(checkoutSessionId("http://localhost:3000/dev/checkout/123")).toBeNull();
  });

  it("reads a subscription's status, items and prices, and finds the plan's item beside the metered one", () => {
    const withMeter = readSubscription({
      id: "sub_1",
      status: "active",
      items: {
        data: [
          { id: "si_meter", price: { id: "price_extra" } },
          { id: "si_plan", price: { id: "price_pro" } },
        ],
      },
    });
    expect(withMeter).toEqual({
      id: "sub_1",
      status: "active",
      items: [
        { id: "si_meter", priceId: "price_extra" },
        { id: "si_plan", priceId: "price_pro" },
      ],
      priceIds: ["price_extra", "price_pro"],
    });
    expect(planItem(withMeter, prices)).toBe("si_plan");
    expect(readSubscription({ id: "sub_2", status: "canceled" })).toEqual({
      id: "sub_2",
      status: "canceled",
      items: [],
      priceIds: [],
    });
    expect(planItem(readSubscription({ id: "sub_2", status: "canceled" }), prices)).toBeNull();
  });
});

describe("planOf", () => {
  it("maps a subscription to the plan the backend should show", () => {
    expect(planOf(null, prices)).toBe("free");
    expect(planOf(sub("active"), prices)).toBe("pro");
    expect(planOf(sub("active", "price_business"), prices)).toBe("business");
    expect(planOf(sub("past_due", "price_business"), prices)).toBe("business");
    expect(planOf(sub("canceled"), prices)).toBe("free");
    expect(planOf(sub("unpaid"), prices)).toBe("free");
    // Can't be told: not paid yet, or a price that is neither plan's.
    expect(planOf(sub("incomplete"), prices)).toBeNull();
    expect(planOf(sub("active", "price_other"), prices)).toBeNull();
  });
});

describe("planSyncProblem", () => {
  it("passes a plan that follows the subscription", () => {
    expect(planSyncProblem(billing("free"), null, prices)).toBeNull();
    expect(planSyncProblem(billing("pro"), sub("active"), prices)).toBeNull();
    expect(planSyncProblem(billing("business"), sub("active", "price_business"), prices)).toBeNull();
    expect(planSyncProblem(billing("free", "canceled"), sub("canceled"), prices)).toBeNull();
  });

  it("P13 after a move down, allows the limit of a higher plan held earlier, and no higher", () => {
    expect(planSyncProblem(billing("pro", "active", 10000), sub("active"), prices, "business")).toBeNull();
    expect(planSyncProblem(billing("free", "canceled", 1000), sub("canceled"), prices, "pro")).toBeNull();
    expect(planSyncProblem(billing("free", "canceled", 10000), sub("canceled"), prices, "pro")).toMatch(
      /limit of 10000/,
    );
  });

  it("flags a plan, a status or a limit that doesn't", () => {
    expect(planSyncProblem(billing("free"), sub("active"), prices)).toMatch(/plan is free.*should be pro/);
    expect(planSyncProblem(billing("pro"), sub("active", "price_business"), prices)).toMatch(
      /should be business/,
    );
    expect(planSyncProblem(billing("pro"), sub("canceled"), prices)).toMatch(/should be free/);
    expect(planSyncProblem(billing("pro", "past_due"), sub("active"), prices)).toMatch(/status is past_due/);
    expect(planSyncProblem(billing("free", "active", 1000), null, prices)).toMatch(/limit of 1000/);
    expect(planSyncProblem(billing("pro", "active", 100), sub("active"), prices)).toMatch(/limit of 100 /);
  });

  it("checks only the limit when the plan can't be told", () => {
    expect(planSyncProblem(billing("free", "incomplete"), sub("incomplete"), prices)).toBeNull();
  });
});

describe("billingSetup", () => {
  const base = parseOptions(["--payments", "stripe-checkout"]);
  const withStripe = { ...base, stripeKey: "sk_test_x", stripePrices: prices };

  it("is off without Stripe, a key or prices, and says why", () => {
    const off = (o: typeof base) => {
      const s = billingSetup(o);
      return s.on ? null : s.reason;
    };
    expect(off(parseOptions([]))).toMatch(/need Stripe/);
    expect(off({ ...withStripe, paidShare: 0 })).toMatch(/paid-share/);
    expect(off({ ...withStripe, stripeKey: null })).toMatch(/SIM_STRIPE_SECRET_KEY/);
    expect(off({ ...withStripe, stripePrices: null })).toMatch(/STRIPE_PRICE_PRO/);
    expect(billingSetup(withStripe).on).toBe(true);
  });

  it("reports what happened to plans, or why they were off", () => {
    expect(new PlanCoverage("they need Stripe").summary()).toMatch(/off, because they need Stripe/);
    const plans = new PlanCoverage(null);
    plans.upgrades.push("b1 pro");
    plans.changes = 2;
    plans.cancellations = 1;
    expect(plans.summary()).toBe(
      "Paid plans: 1 upgrades through Stripe Checkout (b1 pro), 2 plan changes and 1 cancellations through Stripe's API.",
    );
  });
});
