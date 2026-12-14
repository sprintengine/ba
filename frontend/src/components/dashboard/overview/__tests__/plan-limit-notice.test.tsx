import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { BillingInfo, Plan } from "@/lib/api/types";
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
    expect(await screen.findByText(/You’ve used all 100 appointments this month/)).toBeInTheDocument();
    expect(screen.getByText(/paused until next month or an upgrade/)).toBeInTheDocument();
  });

  it("P7 P8 on a paid plan past the limit: bookings carry on, and the extra ones are added to the invoice", async () => {
    show(billing("pro", 1150, 1000, 150, 400));
    expect(await screen.findByText(/You’re 150 appointments over your plan this month/)).toBeInTheDocument();
    expect(screen.getByText(/They add €4 to your next invoice/)).toBeInTheDocument();
    expect(screen.queryByText(/paused/)).not.toBeInTheDocument();
  });
});
