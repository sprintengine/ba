import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SmsSettings } from "@/lib/api/types";
import { textReminders } from "@/lib/copy/settings";
import { expectNoAxeViolations } from "@/test/axe";
import { mockApi, renderDashboard } from "../../test/render";
import { TextRemindersCard } from "../text-reminders-card";

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: nav.replace }),
  usePathname: () => "/dashboard/lumen-physio/settings/billing",
  useSearchParams: () => new URLSearchParams(nav.search),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast }));

const assign = vi.fn();
beforeEach(() => {
  nav.search = "";
  nav.replace.mockClear();
  assign.mockClear();
  vi.stubGlobal("location", {
    ...window.location,
    href: "http://localhost/dashboard/lumen-physio/settings/billing",
    assign,
  });
});
afterEach(() => vi.unstubAllGlobals());

const sms = (patch: Partial<SmsSettings> = {}): SmsSettings => ({
  available: true,
  enabled: false,
  capCents: 2000,
  card: null,
  paymentFailed: false,
  priceCents: 9,
  textsThisMonth: 0,
  centsThisMonth: 0,
  ...patch,
});

function api(settings: () => SmsSettings) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  mockApi((method, path, body) => {
    if (method !== "GET") calls.push({ method, path, body });
    if (path.endsWith("/sms/card")) return { url: "https://checkout.stripe.test/setup" };
    if (path.endsWith("/sms/card/confirm"))
      return sms({ enabled: true, capCents: 3500, card: { brand: "visa", last4: "4242" } });
    if (path.endsWith("/sms") && method === "PATCH") return { ...settings(), ...(body as object) };
    if (path.endsWith("/sms")) return settings();
    return {};
  });
  return calls;
}

describe("TextRemindersCard", () => {
  it("shows nothing while the server can't send texts", async () => {
    const calls = api(() => sms({ available: false }));
    const { container } = renderDashboard(<TextRemindersCard businessId="b1" />);
    await waitFor(() => expect(calls).toEqual([]));
    expect(container).toBeEmptyDOMElement();
  });

  it("adds a card through Checkout with the cap that the owner chose; axe-clean", async () => {
    const calls = api(() => sms());
    const user = userEvent.setup();
    const { container } = renderDashboard(<TextRemindersCard businessId="b1" />);
    expect(await screen.findByText("Send a text with each reminder")).toBeInTheDocument();
    expect(screen.getByText(/€0\.09 a text, on any plan/)).toBeInTheDocument();
    const cap = screen.getByRole("textbox", { name: textReminders.limit });
    await user.clear(cap);
    await user.type(cap, "35");
    await user.click(screen.getByRole("button", { name: "Add a card" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://checkout.stripe.test/setup"));
    expect(calls[0]).toMatchObject({
      method: "POST",
      body: { capCents: 3500, returnUrl: "http://localhost/dashboard/lumen-physio/settings/billing" },
    });
    await expectNoAxeViolations(container);
  });

  it("saves the card on the return from Checkout, once", async () => {
    nav.search = "texts=success&session_id=cs_test_1";
    const calls = api(() => sms());
    renderDashboard(<TextRemindersCard businessId="b1" />);
    expect(await screen.findByText(/your Visa card ending 4242/)).toBeInTheDocument();
    // The input shows the cap that the owner chose at Checkout, not the default that it opened with.
    expect(screen.getByRole("textbox", { name: textReminders.limit })).toHaveValue("35.00");
    expect(calls.filter((c) => c.path.endsWith("/confirm"))).toEqual([
      expect.objectContaining({ body: { sessionId: "cs_test_1" } }),
    ]);
    expect(nav.replace).toHaveBeenCalledWith("/dashboard/lumen-physio/settings/billing");
  });

  it("with a card: switches texts off, shows this month's texts and saves a new cap", async () => {
    const calls = api(() =>
      sms({ enabled: true, card: { brand: "visa", last4: "4242" }, textsThisMonth: 12, centsThisMonth: 108 }),
    );
    const user = userEvent.setup();
    renderDashboard(<TextRemindersCard businessId="b1" />);
    expect(await screen.findByText("12 texts this month, €1.08")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: textReminders.save })).not.toBeInTheDocument();
    await user.click(screen.getByRole("switch", { name: "Send a text with each reminder" }));
    await waitFor(() =>
      expect(calls.at(-1)).toMatchObject({ method: "PATCH", body: { enabled: false, capCents: 2000 } }),
    );

    const cap = screen.getByRole("textbox", { name: textReminders.limit });
    await user.clear(cap);
    await user.type(cap, "50");
    await user.click(screen.getByRole("button", { name: textReminders.save }));
    await waitFor(() => expect(calls.at(-1)).toMatchObject({ method: "PATCH", body: { capCents: 5000 } }));
  });

  it("says that texts are stopped after a failed payment, and offers a new card", async () => {
    api(() => sms({ enabled: true, card: { brand: "visa", last4: "4242" }, paymentFailed: true }));
    renderDashboard(<TextRemindersCard businessId="b1" />);
    expect(await screen.findByText(textReminders.failed.title)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add a new card" })).toBeInTheDocument();
  });
});
