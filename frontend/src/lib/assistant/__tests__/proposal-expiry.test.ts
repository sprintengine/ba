import { describe, expect, it } from "vitest";
import { untilWhen } from "../proposal-expiry";

describe("untilWhen", () => {
  const until = (expiresAt: string) =>
    untilWhen(expiresAt, "Europe/Dublin", "en-IE", new Date("2026-10-01T12:00:00Z"));

  it("names the day a change runs out, unless it's today where the business is", () => {
    expect(until("2026-10-01T21:48:00Z")).toBe("until 22:48");
    // Still 1 October in UTC, but past midnight in Dublin.
    expect(until("2026-10-01T23:30:00Z")).toBe("until tomorrow, 00:30");
    expect(until("2026-10-05T09:00:00Z")).toBe("until Mon, 5 Oct, 10:00");
  });
});
