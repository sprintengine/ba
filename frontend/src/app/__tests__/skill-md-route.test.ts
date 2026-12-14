import { afterEach, describe, expect, it, vi } from "vitest";
import * as skill from "../SKILL.md/route";

afterEach(() => vi.unstubAllEnvs());

describe("/SKILL.md", () => {
  it("W18 serves the setup steps as text, with the business MCP address on this site", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://bookanything.ie");
    const response = skill.GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("https://bookanything.ie/mcp/business");
    expect(body).toContain("https://bookanything.ie/sign-up");
    expect(body).toMatch(/Ask the owner before you change anything/);
  });

  it("W19 gives the clicks for chat apps and one command for coding agents", async () => {
    const body = skill.skillMarkdown("https://bookanything.ie");
    expect(body).toContain("**Claude (claude.ai");
    expect(body).toContain("**ChatGPT");
    expect(body).toContain(
      "claude mcp add --transport http bookanything --scope user https://bookanything.ie/mcp/business",
    );
    expect(body).toContain("codex mcp add bookanything --url https://bookanything.ie/mcp/business");
  });

  it("A13 walks the agent through the whole setup: connect, create, check the draft, then the two links", () => {
    const body = skill.skillMarkdown("https://bookanything.ie");
    const steps = ["## 1. Connect", "## 2. Create the business", "## 3. Check the draft", "## 4. Payments"];
    const positions = steps.map((step) => body.indexOf(step));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const tool of ["create_business", "confirm_action", "start_payments_setup", "get_booking_page"]) {
      expect(body).toContain(`\`${tool}\``);
    }
    expect(body).toContain("https://bookanything.ie/dashboard/<slug>/settings/billing");
    expect(body).not.toMatch(/You can't do this step for them/);
  });

  it("is not found while the business MCP is switched off", () => {
    vi.stubEnv("NEXT_PUBLIC_BUSINESS_MCP_ENABLED", "false");
    expect(skill.GET().status).toBe(404);
  });
});
