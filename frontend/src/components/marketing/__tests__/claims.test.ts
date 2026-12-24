import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../../..");

/** Every source file that a visitor can read words from: not tests, and not the legal pages, which say it their own way. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name === "__tests__" || name === "legal" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("website claims", () => {
  it("W5 says that Stripe's card fees apply wherever it says that we take no cut", () => {
    const alone: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/0% platform fee|take a cut/gi)) {
        const near = text.slice(Math.max(0, match.index - 300), match.index + 300);
        if (!/Stripe/.test(near)) alone.push(`${relative(SRC, file)} at ${match.index}`);
      }
    }
    expect(alone).toEqual([]);
  });

  it("W12 says built for GDPR, not GDPR compliant, until the agreement is published", () => {
    const claims = sourceFiles(SRC).filter((file) => /GDPR[- ]compliant/i.test(readFileSync(file, "utf8")));
    expect(claims.map((file) => relative(SRC, file))).toEqual([]);
  });
});
