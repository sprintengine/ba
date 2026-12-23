import { formErrors } from "@/lib/copy/shared";
import { describe, expect, it } from "vitest";
import { choicesProblem } from "./questions";

describe("choicesProblem", () => {
  it.each([
    [["Only one"], null],
    [Array.from({ length: 50 }, (_, i) => `Choice ${i}`), null],
    [["x".repeat(100)], null],
    [[], formErrors.choices.none],
    [Array.from({ length: 51 }, (_, i) => `Choice ${i}`), formErrors.choices.tooMany(50)],
    [["Fine", " "], formErrors.choices.empty],
    [["x".repeat(101)], formErrors.choices.tooLong(100)],
  ])("%j → %s", (choices, problem) => {
    expect(choicesProblem(choices)).toBe(problem);
  });
});
