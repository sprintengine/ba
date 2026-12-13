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

  it("is not found while the business MCP is switched off", () => {
    vi.stubEnv("NEXT_PUBLIC_BUSINESS_MCP_ENABLED", "false");
    expect(skill.GET().status).toBe(404);
  });
});
