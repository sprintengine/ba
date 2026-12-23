import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingInfo } from "@/lib/api/types";
import { billingSettings } from "@/lib/copy/settings";
import { expectNoAxeViolations } from "@/test/axe";
import { must } from "@/test/must";
import { ASSISTANT_ON, mockApi, renderDashboard } from "../../test/render";
import { BillingSettings } from "../billing-settings";
import { apiError } from "./settings-fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard/lumen-physio/settings/billing",
  useSearchParams: () => new URLSearchParams(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast }));

const assign = vi.fn();
beforeEach(() => {
  toast.error.mockClear();
  assign.mockClear();
  vi.stubGlobal("location", {
    ...window.location,
    href: "http://localhost/dashboard/lumen-physio/settings/billing?checkout=done",
    assign,
  });
});
afterEach(() => vi.unstubAllGlobals());

const usage = (bookingsThisMonth: number, limit: number, extra: Partial<BillingInfo["usage"]> = {}) => ({
  bookingsThisMonth,
  limit,
  extraBookings: 0,
  extraCents: 0,
  betterPlan: null,
  ...extra,
});

const billing = (patch: Partial<BillingInfo> = {}): BillingInfo => ({
  plan: "free",
  status: "active",
  usage: usage(40, 100),
  betaOffer: false,
  prices: [
    {
      plan: "business",
      name: "Busy",
      amountCents: 9900,
      currency: "EUR",
      interval: "month",
      features: ["Priority support"],
    },
    {
      plan: "free",
      name: "Free",
      amountCents: 0,
      currency: "EUR",
      interval: "month",
      features: ["100 bookings"],
    },
    { plan: "pro", name: "Growing", amountCents: 1900, currency: "EUR", interval: "month", features: [] },
  ],
  ...patch,
});

type Routes = { info?: () => unknown; checkout?: () => unknown; portal?: () => unknown };

function api(routes: Routes = {}) {
  const posts: { path: string; body: unknown }[] = [];
  const fetchMock = mockApi((method, path, body) => {
    if (path.endsWith("/ai/usage")) return apiError(500, "INTERNAL_SERVER_ERROR", "AI usage is unavailable.");
    if (path.endsWith("/billing/checkout")) {
      posts.push({ path, body });
      return routes.checkout ? routes.checkout() : { url: "https://checkout.stripe.test/c1" };
    }
    if (path.endsWith("/billing/portal")) {
      posts.push({ path, body });
      return routes.portal ? routes.portal() : { url: "https://billing.stripe.test/p1" };
    }
    if (path.endsWith("/billing")) return routes.info ? routes.info() : billing();
    return {};
  });
  return { fetchMock, posts };
}

const planNames = () =>
  screen
    .getAllByText(/^(Free|Growing|Busy)$/)
    .map((el) => el.textContent)
    .filter((t, i, all) => all.indexOf(t) === i);

describe("BillingSettings", () => {
  it("tells admins that only owners manage billing, without asking for billing data", () => {
    const { fetchMock } = api();
    renderDashboard(<BillingSettings />, "admin");
    expect(screen.getByText(billingSettings.ownerOnly.label)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/billing"))).toBe(false);
  });

  it("shows the error and retries", async () => {
    let fail = true;
    api({
      info: () => (fail ? apiError(500, "INTERNAL_SERVER_ERROR", "Billing is unavailable.") : billing()),
    });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    expect(await screen.findByText("Billing is unavailable.")).toBeInTheDocument();
    fail = false;
    const [retry] = screen.getAllByRole("button", { name: "Try again" });
    await user.click(must(retry, "retry button"));
    expect(await screen.findByText(/^You're on /)).toBeInTheDocument();
  });

  it("on Free: the usage meter, the plans in order and upgrade buttons; axe-clean", async () => {
    api();
    // With Bo, so the AI credits card is there (it isn't where nothing uses the credits).
    const { container } = renderDashboard(<BillingSettings />, "owner", ASSISTANT_ON);
    const meter = await screen.findByRole("meter", { name: "Appointments this month" });
    expect(meter).toHaveAttribute("aria-valuenow", "40");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(screen.getByText("40 / 100")).toBeInTheDocument();
    expect(screen.queryByText(billingSettings.usage.freeClose)).not.toBeInTheDocument();
    expect(screen.getByText(billingSettings.freeHelp)).toBeInTheDocument();
    // The plan you're on is the card above; the list is what you can move to.
    expect(planNames()).toEqual(["Growing", "Busy"]);
    expect(screen.getByRole("button", { name: "Upgrade to Growing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Busy" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: billingSettings.manage })).not.toBeInTheDocument();
    // The AI card fails on its own without taking the page down.
    expect(await screen.findByText("AI usage is unavailable.")).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it("warns as the free limit gets close, and when it's reached", async () => {
    api({ info: () => billing({ usage: usage(75, 100) }) });
    const { unmount } = renderDashboard(<BillingSettings />);
    expect(await screen.findByText(billingSettings.usage.freeClose)).toBeInTheDocument();
    unmount();

    api({ info: () => billing({ usage: usage(120, 100) }) });
    renderDashboard(<BillingSettings />);
    expect(await screen.findByText(billingSettings.usage.freeFull)).toBeInTheDocument();
  });

  it("sends the owner to checkout, coming back to this page", async () => {
    const { posts } = api();
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    await user.click(await screen.findByRole("button", { name: "Upgrade to Growing" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://checkout.stripe.test/c1"));
    expect(posts).toEqual([
      {
        path: "/v1/businesses/b1/billing/checkout",
        body: { plan: "pro", returnUrl: "http://localhost/dashboard/lumen-physio/settings/billing" },
      },
    ]);
  });

  it("explains when plan changes aren't set up on the server", async () => {
    api({ checkout: () => apiError(503, "PAYMENTS_NOT_CONFIGURED", "Stripe isn't configured.") });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    await user.click(await screen.findByRole("button", { name: "Upgrade to Busy" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(billingSettings.notReady);
    expect(alert).toHaveTextContent("Stripe isn't configured.");
    expect(assign).not.toHaveBeenCalled();
  });

  it("reports other checkout failures", async () => {
    api({ checkout: () => apiError(409, "CONFLICT", "A checkout is already open.") });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    await user.click(await screen.findByRole("button", { name: "Upgrade to Growing" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("A checkout is already open."));
  });

  it("on a paid plan: its name, status, usage against its limit, the portal and switching plans", async () => {
    const { posts } = api({
      info: () => billing({ plan: "pro", status: "past_due", usage: usage(1, 1000) }),
    });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    expect(await screen.findByText(billingSettings.current("Growing"))).toBeInTheDocument();
    expect(screen.getByText(billingSettings.status.past_due!)).toBeInTheDocument();
    expect(screen.getByText(billingSettings.paidHelp)).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Appointments this month" })).toHaveAttribute(
      "aria-valuemax",
      "1000",
    );
    expect(screen.getByText("1 / 1,000")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch to Busy" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /to Growing/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: billingSettings.manage }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://billing.stripe.test/p1"));
    expect(posts[0]?.path).toBe("/v1/businesses/b1/billing/portal");
  });

  it("P8 past a paid plan's limit: how many bookings are extra and what they add to the invoice", async () => {
    api({
      info: () => billing({ plan: "pro", usage: usage(1150, 1000, { extraBookings: 150, extraCents: 400 }) }),
    });
    renderDashboard(<BillingSettings />);
    expect(
      await screen.findByText(billingSettings.usage.extra("150 appointments", "€4")),
    ).toBeInTheDocument();
    expect(screen.queryByText(billingSettings.usage.freeFull)).not.toBeInTheDocument();
  });

  it("P11 says when the next plan up would cost no more than the extra bookings", async () => {
    api({
      info: () =>
        billing({
          plan: "pro",
          usage: usage(5000, 1000, { extraBookings: 4000, extraCents: 8000, betterPlan: "business" }),
        }),
    });
    renderDashboard(<BillingSettings />);
    expect(
      await screen.findByText(/adds €80 to your next invoice\. Busy would cost you no more than this\./),
    ).toBeInTheDocument();
  });

  it("P17 on Free during the beta, the plans say they are 50% off for the first 12 months", async () => {
    api({ info: () => billing({ betaOffer: true }) });
    const { unmount } = renderDashboard(<BillingSettings />);
    expect(await screen.findByText(new RegExp(billingSettings.plans.beta))).toBeInTheDocument();
    unmount();

    api();
    renderDashboard(<BillingSettings />);
    await screen.findByText(/^You're on /);
    expect(screen.queryByText(new RegExp(billingSettings.plans.beta))).not.toBeInTheDocument();
  });

  it("on a paid plan, switching plans goes through the portal (a second checkout is refused)", async () => {
    const { posts } = api({ info: () => billing({ plan: "pro", status: "active" }) });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    await user.click(await screen.findByRole("button", { name: "Switch to Busy" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://billing.stripe.test/p1"));
    expect(posts.map((p) => p.path)).toEqual(["/v1/businesses/b1/billing/portal"]);
  });

  it("after a paid plan was cancelled, switching starts a new checkout", async () => {
    const { posts } = api({ info: () => billing({ plan: "pro", status: "canceled" }) });
    const user = userEvent.setup();
    renderDashboard(<BillingSettings />);
    await user.click(await screen.findByRole("button", { name: "Switch to Busy" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://checkout.stripe.test/c1"));
    expect(posts.map((p) => p.path)).toEqual(["/v1/businesses/b1/billing/checkout"]);
  });

  it("falls back to the published prices when the server lists none", async () => {
    api({ info: () => billing({ prices: [] }) });
    renderDashboard(<BillingSettings />);
    expect(await screen.findByText(/1,000 bookings a month/)).toBeInTheDocument();
    expect(planNames()).toEqual(["Growing", "Busy"]);
  });
});
