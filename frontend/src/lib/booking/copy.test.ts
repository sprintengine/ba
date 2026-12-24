import { describe, expect, it } from "vitest";
import {
  bookingSummary,
  cancelBooking,
  cancellationRules as rules,
  extrasStep,
  reviewStep,
} from "@/lib/copy/booking";
import { afterEach, beforeEach, vi } from "vitest";
import { business, managedBooking } from "./__tests__/fixtures";
import {
  cancellationSummary,
  contactLine,
  extrasStepDescription,
  formatCountdown,
  paymentModeCopy,
  refundCopy,
  seeYouWhen,
  submitLabel,
} from "./copy";

describe("cancellationSummary", () => {
  it("summarises the cancellation policy", () => {
    expect(cancellationSummary(business.policies, "full", "Lumen")).toBe(
      `${rules.fullRefund("up to 24 hours before")} ${rules.laterPart(50)}`,
    );
    expect(cancellationSummary(business.policies, "at_venue", "Lumen")).toBe(
      rules.free("up to 24 hours before"),
    );
    expect(
      cancellationSummary({ ...business.policies, allowCustomerCancel: false }, "full", "Lumen"),
    ).toMatch(/Contact Lumen/);
  });

  it("words notice periods and late refunds", () => {
    const p = business.policies;
    expect(cancellationSummary({ ...p, cancellationNoticeHours: 0 }, "full", "Lumen")).toBe(
      rules.fullRefund(rules.anyTime),
    );
    expect(
      cancellationSummary(
        { ...p, cancellationNoticeHours: 48, lateCancellationRefundPercent: 0 },
        "deposit",
        "L",
      ),
    ).toBe(`${rules.fullRefund("up to 2 days before")} ${rules.laterNone}`);
    expect(
      cancellationSummary(
        { ...p, cancellationNoticeHours: 1, lateCancellationRefundPercent: 100 },
        "full",
        "L",
      ),
    ).toBe(`${rules.fullRefund("up to 1 hour before")} ${rules.laterFull}`);
  });
});

describe("refundCopy", () => {
  it("explains the refund a cancellation would give", () => {
    expect(refundCopy(managedBooking())).toBe(cancelBooking.fullRefund("€70"));
    expect(
      refundCopy(
        managedBooking({ refundPreview: { amountCents: 3500, reason: "Late cancellation: 50% refund." } }),
      ),
    ).toBe(`${cancelBooking.partRefund("€35", "€35")} Late cancellation: 50% refund.`);
    expect(refundCopy(managedBooking({ refundPreview: { amountCents: 0, reason: "Too late." } }))).toBe(
      `${cancelBooking.noRefund("€70")} Too late.`,
    );
    expect(
      refundCopy(managedBooking({ amountPaidCents: 0, paymentStatus: "pay_at_venue", refundPreview: null })),
    ).toBe(cancelBooking.nothingOnline);
    expect(refundCopy(managedBooking({ amountPaidCents: 0, paymentStatus: "pending" }))).toBe(
      cancelBooking.notPaidYet,
    );
  });

  it("counts only what is still paid after earlier refunds", () => {
    const partlyRefunded = { amountPaidCents: 7000, amountRefundedCents: 2000 };
    expect(
      refundCopy(managedBooking({ ...partlyRefunded, refundPreview: { amountCents: 5000, reason: "" } })),
    ).toBe(cancelBooking.fullRefund("€50"));
    expect(
      refundCopy(managedBooking({ ...partlyRefunded, refundPreview: { amountCents: 2550, reason: "  " } })),
    ).toBe(cancelBooking.partRefund("€25.50", "€24.50"));
    expect(refundCopy(managedBooking({ amountRefundedCents: 7000 }))).toBe(cancelBooking.nothingOnline);
    expect(
      refundCopy(managedBooking({ ...partlyRefunded, refundPreview: { amountCents: 0, reason: "" } })),
    ).toBe(cancelBooking.noFurtherRefund("€50"));
    expect(refundCopy(managedBooking({ refundPreview: null }))).toBe(cancelBooking.noRefund("€70"));
  });

  it("refunds only what was paid online and says the business settles in-person money", () => {
    // A €20 deposit paid online, the €50 balance paid at the venue.
    const split = { amountPaidCents: 7000, amountPaidInPersonCents: 5000 };
    const inPerson = ` ${cancelBooking.paidInPerson("€50")}`;
    expect(refundCopy(managedBooking({ ...split, refundPreview: { amountCents: 2000, reason: "" } }))).toBe(
      cancelBooking.fullRefund("€20") + inPerson,
    );
    expect(
      refundCopy(
        managedBooking({ ...split, refundPreview: { amountCents: 1000, reason: "Late cancellation." } }),
      ),
    ).toBe(`${cancelBooking.partRefund("€10", "€10")} Late cancellation.${inPerson}`);
    expect(refundCopy(managedBooking({ ...split, refundPreview: null }))).toBe(
      cancelBooking.noRefund("€20") + inPerson,
    );
    // Paid in full at the venue: nothing comes back online.
    expect(
      refundCopy(
        managedBooking({ amountPaidCents: 7000, amountPaidInPersonCents: 7000, refundPreview: null }),
      ),
    ).toBe(`${cancelBooking.nothingOnline} ${cancelBooking.paidInPerson("€70")}`);
  });
});

describe("formatCountdown", () => {
  it("formats the hold countdown", () => {
    expect(formatCountdown(24 * 60_000 + 5_000)).toBe("24:05");
    expect(formatCountdown(500)).toBe("0:01");
  });
});

describe("seeYouWhen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-05T08:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("says today, tomorrow or the date, in the business timezone", () => {
    expect(seeYouWhen("2026-10-05T13:00:00Z", "Europe/Dublin")).toBe("later today at 14:00");
    expect(seeYouWhen("2026-10-06T08:30:00Z", "Europe/Dublin")).toBe("tomorrow at 09:30");
    expect(seeYouWhen("2026-10-09T08:30:00Z", "Europe/Dublin")).toMatch(/^on Friday/);
  });
});

describe("flow copy", () => {
  it("describes the extras step by what the service offers", () => {
    expect(extrasStepDescription({ options: [1], addons: [1] })).toBe(extrasStep.optionAndExtras);
    expect(extrasStepDescription({ options: [1], addons: [] })).toBe(extrasStep.option);
    expect(extrasStepDescription({ options: [], addons: [1] })).toBe(extrasStep.extras);
  });

  it("joins the business's phone and email", () => {
    expect(contactLine({ contactPhone: "+353 1", contactEmail: "a@b.ie" })).toBe("+353 1 or a@b.ie");
    expect(contactLine({ contactPhone: null, contactEmail: "a@b.ie" })).toBe("a@b.ie");
    expect(contactLine({ contactPhone: null, contactEmail: null })).toBe("");
  });
});

describe("payment copy", () => {
  const q = { dueNowCents: 1500, dueLaterCents: 6500 };
  it("explains how paying works", () => {
    expect(paymentModeCopy({ ...q, mode: "free" }, "EUR", "en-IE")).toBeNull();
    expect(paymentModeCopy({ ...q, mode: "full" }, "EUR", "en-IE")).toBe(bookingSummary.paidInFull);
    expect(paymentModeCopy({ ...q, mode: "deposit" }, "EUR", "en-IE")).toBe(
      bookingSummary.deposit("€15", "€65"),
    );
    expect(paymentModeCopy({ ...q, mode: "at_venue" }, "EUR", "en-IE")).toBe(bookingSummary.inPerson);
  });

  it("labels the submit button by what happens next", () => {
    expect(
      submitLabel(
        { requiresApproval: false },
        { mode: "deposit", dueNowCents: 1500, totalCents: 4000 },
        "EUR",
        "en-IE",
        "appointment",
      ),
    ).toBe(reviewStep.continueToPayment("€15"));
    expect(
      submitLabel(
        { requiresApproval: true },
        { mode: "at_venue", dueNowCents: 0, totalCents: 2000 },
        "EUR",
        "en-IE",
        "appointment",
      ),
    ).toBe(reviewStep.sendRequest);
    expect(
      submitLabel(
        { requiresApproval: false },
        { mode: "at_venue", dueNowCents: 0, totalCents: 2000 },
        "EUR",
        "en-IE",
        "appointment",
      ),
    ).toBe(reviewStep.confirmInPerson("appointment", "€20"));
    expect(
      submitLabel(
        { requiresApproval: false },
        { mode: "free", dueNowCents: 0, totalCents: 0 },
        "EUR",
        "en-IE",
        "appointment",
      ),
    ).toBe(reviewStep.confirm("appointment"));
  });
});
