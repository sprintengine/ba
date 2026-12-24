import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { BillingInfo, Plan } from "@/lib/api/types";
import * as copy from "@/lib/copy/dashboard";
import { mockApi, renderDashboard } from "../../test/render";
import { PlanLimitNotice } from "../plan-limit-notice";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard/lumen-physio",
  useSearchParams: () => new URLSearchParams(),
}));

const billing = (
  plan: Plan,
  used: number,
  limit: number,
  extraBookings = 0,
  extraCents = 0,
): BillingInfo => ({
  plan,
  status: "active",
  usage: { bookingsThisMonth: used, limit, extraBookings, extraCents, betterPlan: null },
  prices: [],
  betaOffer: false,
});

function show(info: BillingInfo) {
  mockApi((_method, path) => (path.endsWith("/billing") ? info : {}));
  return renderDashboard(<PlanLimitNotice />);
}

describe("PlanLimitNotice", () => {
  it("P6 on Free at the limit: online bookings are paused", async () => {
    show(billing("free", 100, 100));
    expect(await screen.findByText(copy.overview.planLimit.reached(100, "appointments"))).toBeInTheDocument();
    expect(screen.getByText(copy.overview.planLimit.reachedNext)).toBeInTheDocument();
  });

  it("P7 P8 on a paid plan past the limit: bookings carry on, and the extra ones are added to the invoice", async () => {
    show(billing("pro", 1150, 1000, 150, 400));
    expect(await screen.findByText(copy.overview.planLimit.over("150", "appointments"))).toBeInTheDocument();
    expect(screen.getByText(copy.overview.planLimit.overCost("€4"))).toBeInTheDocument();
    expect(screen.queryByText(copy.overview.planLimit.reachedNext)).not.toBeInTheDocument();
  });
});
