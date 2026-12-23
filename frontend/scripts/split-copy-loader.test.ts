import { describe, expect, it } from "vitest";
import { splitCopy } from "./split-copy-loader";

const SOURCE = `
/** Prices. */
const each = (price: string) => \`\${price} each\`;
export type Plan = { name: string };
export const promises = { eu: "Kept in the EU" };
export const plans = { text: each, free: { name: "Free" } satisfies Plan };
export const faq = { data: promises.eu };
`;
const split = (only?: string) => splitCopy(SOURCE, "/app/src/lib/copy/marketing.ts", only ?? null);

describe("splitCopy", () => {
  it("turns the file into one re-export for each export", () => {
    expect(split().split("\n")).toEqual([
      'export { promises } from "./marketing.ts?words=promises";',
      'export { plans } from "./marketing.ts?words=plans";',
      'export { faq } from "./marketing.ts?words=faq";',
    ]);
  });

  it("keeps the helpers and types that an export uses, and nothing else", () => {
    const plans = split("plans");
    expect(plans).toContain("const each =");
    expect(plans).toContain("export type Plan");
    expect(plans).not.toContain("Kept in the EU");
    expect(split("promises")).not.toContain("const each =");
  });

  it("imports the other exports that an export uses", () => {
    expect(split("faq")).toContain('import { promises } from "./marketing.ts?words=promises";');
  });

  it("stops the build for an export that isn't there", () => {
    expect(() => split("gone")).toThrow("no export called gone");
  });
});
