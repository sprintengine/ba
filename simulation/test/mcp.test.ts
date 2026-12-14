import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  codeFrom,
  isServerFailure,
  parseToolAnswer,
  pkceFor,
  REDIRECT_URI,
  setupWriteProblem,
  toolCall,
} from "../src/mcp";
import { Rng } from "../src/rng";

describe("pkceFor", () => {
  it("makes the S256 challenge of a verifier", () => {
    // RFC 7636, appendix B.
    const pkce = pkceFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");
    expect(pkce.challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("takes a seeded token as the verifier", () => {
    const verifier = new Rng("seed").token(64);
    expect(pkceFor(verifier).challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });

  it("refuses a verifier that is too short or has other characters", () => {
    expect(() => pkceFor("short")).toThrow();
    expect(() => pkceFor(`${"a".repeat(50)} b`)).toThrow();
  });
});

describe("codeFrom", () => {
  it("reads the code when the state matches", () => {
    expect(codeFrom(`${REDIRECT_URI}?code=abc&state=s1`, "s1")).toEqual({ ok: true, code: "abc" });
  });

  it("says why there is no code", () => {
    const problem = (url: string) => {
      const r = codeFrom(url, "s1");
      return r.ok ? null : r.problem;
    };
    expect(problem(`${REDIRECT_URI}?error=access_denied&state=s1`)).toContain("access_denied");
    expect(problem(`${REDIRECT_URI}?code=abc&state=other`)).toContain("state");
    expect(problem(`${REDIRECT_URI}?state=s1`)).toContain("no code");
    expect(problem("https://elsewhere.example/callback?code=abc&state=s1")).toContain("not the app");
    expect(problem("not a url")).toContain("not a URL");
  });
});

describe("toolCall and parseToolAnswer", () => {
  it("builds a tools/call request", () => {
    expect(toolCall(3, "list_services", { business: "x" })).toEqual({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "list_services", arguments: { business: "x" } },
    });
  });

  it("returns the structured result", () => {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { structuredContent: { a: 1 } } });
    expect(parseToolAnswer(body, "application/json")).toEqual({ ok: true, value: { a: 1 } });
  });

  it("reads the last event of a streamed answer", () => {
    const first = JSON.stringify({ jsonrpc: "2.0", method: "notifications/progress" });
    const last = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { structuredContent: { b: 2 } } });
    const text = `event: message\r\ndata: ${first}\r\n\r\nevent: message\r\ndata: ${last}\r\n\r\n`;
    expect(parseToolAnswer(text, "text/event-stream")).toEqual({ ok: true, value: { b: 2 } });
  });

  it("returns the code and message of a failed tool", () => {
    const failed = (text: string) =>
      JSON.stringify({ jsonrpc: "2.0", id: 1, result: { isError: true, content: [{ type: "text", text }] } });
    expect(parseToolAnswer(failed("INVALID_REQUEST: Check the fields. name: Required"), null)).toEqual({
      ok: false,
      code: "INVALID_REQUEST",
      message: "Check the fields. name: Required",
    });
    expect(parseToolAnswer(failed("something odd"), null)).toEqual({
      ok: false,
      code: "TOOL_ERROR",
      message: "something odd",
    });
  });

  it("tells a JSON-RPC error and a malformed answer apart", () => {
    const rpc = JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32602, message: "Unknown tool" } });
    expect(parseToolAnswer(rpc, null)).toEqual({ ok: false, code: "RPC_-32602", message: "Unknown tool" });
    expect(parseToolAnswer("<html>", null)).toMatchObject({ ok: false, code: "BAD_RESPONSE" });
    expect(parseToolAnswer(JSON.stringify({ jsonrpc: "2.0", id: 1 }), null)).toMatchObject({
      ok: false,
      code: "BAD_RESPONSE",
    });
    expect(parseToolAnswer(JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), null)).toMatchObject({
      ok: false,
      code: "BAD_RESPONSE",
    });
  });

  it("counts an internal failure as the server's", () => {
    expect(isServerFailure("INTERNAL_SERVER_ERROR")).toBe(true);
    expect(isServerFailure("SERVICE_UNAVAILABLE")).toBe(true);
    expect(isServerFailure("CONFLICT")).toBe(false);
  });
});

describe("setupWriteProblem", () => {
  const write = (afterBooking: boolean, proposed: string | null, confirmed: string | null) => ({
    tool: "create_service",
    afterBooking,
    proposed,
    confirmed,
  });

  it("lets the app confirm setup changes before the first booking", () => {
    expect(setupWriteProblem(write(false, "awaiting_confirmation", "confirmed"))).toBeNull();
    expect(setupWriteProblem(write(false, "awaiting_approval", null))).toContain(
      "expected awaiting_confirmation",
    );
    expect(setupWriteProblem(write(false, "awaiting_confirmation", "failed"))).toContain(
      "expected confirmed",
    );
  });

  it("makes them wait for approval after it", () => {
    expect(setupWriteProblem(write(true, "awaiting_approval", "awaiting_approval"))).toBeNull();
    expect(setupWriteProblem(write(true, "awaiting_confirmation", "confirmed"))).toContain(
      "after the first booking",
    );
    expect(setupWriteProblem(write(true, "awaiting_approval", "confirmed"))).toContain(
      "expected awaiting_approval",
    );
  });

  it("leaves a confirmation that never came to expected-outcome", () => {
    expect(setupWriteProblem(write(false, "awaiting_confirmation", null))).toBeNull();
  });
});
