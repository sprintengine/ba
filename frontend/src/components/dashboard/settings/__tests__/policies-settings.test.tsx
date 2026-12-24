import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Business, PaymentsStatus, UpdateBusiness } from "@/lib/api/types";
import { bookingRules } from "@/lib/copy/settings";
import { expectNoAxeViolations } from "@/test/axe";
import { business, mockApi, renderDashboard } from "../../test/render";
import { PoliciesSettings } from "../policies-settings";
import { invalidRequest } from "./settings-fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard/lumen-physio/settings/policies",
  useSearchParams: () => new URLSearchParams(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast }));

beforeEach(() => toast.success.mockClear());
afterEach(() => vi.unstubAllGlobals());

const payments = (provider: PaymentsStatus["provider"]): PaymentsStatus => ({
  provider,
  connectMethod: null,
  canConnectExisting: false,
  accountId: null,
  accountName: null,
  connected: provider === "stripe",
  chargesEnabled: provider === "stripe",
  detailsSubmitted: provider === "stripe",
});

function api({
  provider = "dev",
  patch,
}: { provider?: PaymentsStatus["provider"]; patch?: (b: UpdateBusiness) => unknown } = {}) {
  const patches: UpdateBusiness[] = [];
  mockApi((method, path, body) => {
    if (path.endsWith("/payments/status")) return payments(provider);
    if (path === "/v1/businesses/b1" && method === "PATCH") {
      const input = body as UpdateBusiness;
      patches.push(input);
      if (patch) return patch(input);
      return { ...business, policies: { ...business.policies, ...input.policies } } satisfies Business;
    }
    return {};
  });
  return patches;
}

const summary = () => screen.getByText(/full refund if they cancel|can't cancel online\./);

describe("PoliciesSettings", () => {
  it("shows the current policies and a plain-language summary, axe-clean", async () => {
    api();
    const { container } = renderDashboard(<PoliciesSettings />);
    expect(screen.getByRole("heading", { name: "Booking rules" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: bookingRules.when.notice })).toHaveTextContent("1 hour");
    expect(screen.getByRole("textbox", { name: bookingRules.when.ahead })).toHaveValue("60");
    expect(screen.getByRole("switch", { name: bookingRules.when.phone })).not.toBeChecked();
    expect(screen.getByRole("combobox", { name: bookingRules.cancelling.late })).toHaveTextContent(
      "No refund",
    );
    expect(summary()).toHaveTextContent(
      bookingRules.cancelling.summary.upTo("Patients", 24, bookingRules.cancelling.summary.lateNone),
    );
    await expectNoAxeViolations(container);
  });

  it("updates the summary as the policy changes", async () => {
    api();
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    await user.click(screen.getByRole("switch", { name: "Let people cancel online" }));
    expect(summary()).toHaveTextContent(bookingRules.cancelling.summary.notOnline("Patients"));
    await user.click(screen.getByRole("switch", { name: "Let people cancel online" }));
    const hours = screen.getByRole("textbox", { name: bookingRules.cancelling.freeUntil });
    await user.clear(hours);
    await user.type(hours, "0");
    expect(summary()).toHaveTextContent(bookingRules.cancelling.summary.anyTime("Patients"));
  });

  it("saves the policies chosen with the keyboard", async () => {
    const patches = api();
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    const notice = screen.getByRole("combobox", { name: bookingRules.when.notice });
    notice.focus();
    await user.keyboard("{Enter}");
    await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: "2 hours" }));
    expect(notice).toHaveTextContent("2 hours");

    const refund = screen.getByRole("combobox", { name: bookingRules.cancelling.late });
    await user.click(refund);
    await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: "50%" }));
    await user.click(screen.getByRole("switch", { name: bookingRules.when.phone }));
    const nextOnly = screen.getByRole("switch", { name: bookingRules.when.nextOnly });
    expect(nextOnly).toHaveAccessibleDescription(/see the earliest free time/);
    await user.click(nextOnly);
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toEqual({
      policies: {
        ...business.policies,
        minNoticeMinutes: 120,
        lateCancellationRefundPercent: 50,
        requireCustomerPhone: true,
        nextAvailableOnly: true,
      },
    });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Changes saved")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("validates on the client against the backend's limits", async () => {
    const patches = api();
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    const ahead = screen.getByRole("textbox", { name: bookingRules.when.ahead });
    await user.clear(ahead);
    await user.type(ahead, "1000");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(ahead).toHaveAccessibleDescription(
      new RegExp(bookingRules.errors.daysMax.replace(/[()]/g, "\\$&")),
    );
    expect(ahead).toHaveAttribute("aria-invalid", "true");
    expect(ahead).toHaveFocus();
    expect(patches).toEqual([]);
  });

  it("puts the server's policies.* field errors under the matching field", async () => {
    api({ patch: () => invalidRequest({ "policies.holdMinutes": "Must be between 5 and 1440" }) });
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    const hold = screen.getByRole("textbox", { name: bookingRules.paying.keep });
    await user.clear(hold);
    await user.type(hold, "45");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByRole("textbox", {
        name: bookingRules.paying.keep,
        description: /between 5 and 1440/,
      }),
    ).toHaveAttribute("aria-invalid", "true");
    expect(hold).toHaveFocus();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("with Stripe, explains and enforces the 30-minute hold", async () => {
    api({ provider: "stripe" });
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    const hold = screen.getByRole("textbox", { name: bookingRules.paying.keep });
    expect(await screen.findByText(bookingRules.paying.keepHelpStripe)).toBeInTheDocument();
    await user.clear(hold);
    await user.type(hold, "10");
    await user.tab();
    expect(hold).toHaveValue("30");
  });

  it("discards unsaved changes", async () => {
    api();
    const user = userEvent.setup();
    renderDashboard(<PoliciesSettings />);
    await user.click(screen.getByRole("switch", { name: bookingRules.cancelling.move }));
    expect(screen.getByRole("switch", { name: bookingRules.cancelling.move })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Undo changes" }));
    expect(screen.getByRole("switch", { name: bookingRules.cancelling.move })).toBeChecked();
    expect(screen.queryByRole("button", { name: "Undo changes" })).not.toBeInTheDocument();
  });
});
