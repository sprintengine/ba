import { afterEach, describe, expect, it, vi } from "vitest";

/** Both pages' words, as a build with these settings has them. */
async function words(name: string, address: string) {
  vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", name);
  vi.stubEnv("NEXT_PUBLIC_COMPANY_ADDRESS", address);
  vi.resetModules();
  const { terms, privacy } = await import("./legal");
  return { terms: JSON.stringify(terms.sections), privacy: JSON.stringify(privacy.sections) };
}

describe("who runs bookanything, on the legal pages", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("names the company and its address once they are set", async () => {
    const { terms, privacy } = await words("Example Bookings", "1 Example Street, Dublin");
    expect(terms).toContain("software provided by Example Bookings, 1 Example Street, Dublin (");
    expect(privacy).toContain("run by Example Bookings, 1 Example Street, Dublin. Type of company");
    expect(privacy).toContain("Postal address: Example Bookings, 1 Example Street, Dublin.");
  });

  it("says so while either is missing", async () => {
    const { terms, privacy } = await words("Example Bookings", "");
    expect(terms).toContain("[[legal entity and registered address]]");
    expect(privacy).toContain("registered address: [[To be confirmed]]");
    expect(privacy).toContain("postal address: [[To be confirmed]]");
    expect(terms + privacy).not.toContain("Example Bookings");
  });
});
