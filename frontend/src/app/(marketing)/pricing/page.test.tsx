import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PLANS } from "@/components/marketing/plans";
import { betaOffer, pricing, pricingFaq } from "@/lib/copy/marketing";
import PricingPage, { metadata } from "./page";

const usePublicBeta = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock("@/lib/api/public-beta", () => ({ usePublicBeta }));

beforeEach(() => usePublicBeta.mockReturnValue(false));

describe("pricing page", () => {
  it("W4 takes every price in its description from plans.ts", () => {
    for (const plan of PLANS.slice(1)) expect(metadata.description).toContain(`${plan.name} €${plan.price}`);
  });

  it("W1 W2 opens with the free plan and never charging for each member of staff", () => {
    render(<PricingPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Free for 100 bookings a month/);
    const lead = screen.getByText(pricing.body);
    expect(lead).toHaveTextContent(/as many services and staff as you need/);
    expect(lead).toHaveTextContent(/never charge for each member of staff, on any plan/);
    expect(lead).toHaveTextContent(/don't need a card/);
  });

  it("W14 W15 shows the beta offer only while the beta is on", () => {
    const offer = betaOffer;
    expect(offer).toMatch(/50% off for your first 12 months/);
    const { unmount } = render(<PricingPage />);
    expect(screen.queryByText(offer)).not.toBeInTheDocument();
    unmount();

    usePublicBeta.mockReturnValue(true);
    render(<PricingPage />);
    expect(screen.getByText(offer)).toBeInTheDocument();
  });

  it("W6 W10 W16 says what Stripe charges, where the data is, and that paid plans drop the badge", async () => {
    render(<PricingPage />);
    await userEvent.click(screen.getByRole("button", { name: pricingFaq.cut.question }));
    expect(screen.getByRole("link", { name: pricingFaq.cut.link })).toHaveAttribute(
      "href",
      "https://stripe.com/ie/pricing",
    );
    expect(screen.getByText(/1\.5% \+ €0\.25/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/Irish-owned\. Your bookings and customer data are stored in the EU\./),
    ).not.toHaveLength(0);
    expect(screen.getAllByText(/"Powered by bookanything" badge/)).not.toHaveLength(0);
  });
});
