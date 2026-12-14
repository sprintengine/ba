import { describe, expect, it } from "vitest";
import { simPhone, TextCoverage, textCountProblem } from "../src/texts";

describe("texts", () => {
  it("gives each customer the same number from the range kept for fiction", () => {
    expect(simPhone("a@sim.bookanything.test")).toBe(simPhone("a@sim.bookanything.test"));
    expect(simPhone("a@sim.bookanything.test")).toMatch(/^\+447700900\d{3}$/);
    expect(simPhone("b@sim.bookanything.test")).not.toBe(simPhone("a@sim.bookanything.test"));
  });

  it("holds the owner's count to the texts recorded around the read, at 9 cents each", () => {
    expect(textCountProblem({ textsThisMonth: 3, centsThisMonth: 27 }, 3, 4)).toBeNull();
    expect(textCountProblem({ textsThisMonth: 2, centsThisMonth: 18 }, 3, 3)).toMatch(/sees 2 texts/);
    expect(textCountProblem({ textsThisMonth: 5, centsThisMonth: 45 }, 3, 4)).toMatch(/3 to 4 are recorded/);
    expect(textCountProblem({ textsThisMonth: 3, centsThisMonth: 30 }, 3, 3)).toMatch(/costing 30 cents/);
  });

  it("says which businesses switched texts on, or why none did", () => {
    const coverage = new TextCoverage();
    expect(coverage.summary()).toBe("Text reminders: no business switched them on.");
    coverage.off = "the server can't send texts";
    expect(coverage.summary()).toMatch(/because the server can't send texts/);
    coverage.on.push("b1", "b3");
    coverage.failures.push("b2: the card wasn't saved");
    expect(coverage.summary()).toBe(
      "Text reminders: switched on with a card through Checkout for b1, b3. Failed: b2: the card wasn't saved.",
    );
  });
});
