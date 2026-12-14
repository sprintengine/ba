/**
 * The pure parts of the owner who sets up through an AI agent (`actions/agent.ts`): the OAuth authorization code flow
 * with PKCE that an MCP client runs, the JSON-RPC exchange with the business MCP server, and the approval rule for
 * setup changes (docs/specs/agent-setup.md, A9 and A10), which the `agent-setup` invariant checks.
 */
import { createHash } from "node:crypto";

/** The business MCP server, and the metadata that names its OAuth resource. */
export const MCP_PATH = "/v1/mcp/business";
export const PROTECTED_RESOURCE_PATH = "/.well-known/oauth-protected-resource/mcp/business";
/** Where the simulated app says the browser goes back to (it never does: the code is read from the consent's answer). */
export const REDIRECT_URI = "https://client.example/callback";
export const SCOPE = "business:read business:write";
export const PROTOCOL_VERSION = "2025-11-25";

export type Pkce = { verifier: string; challenge: string };

/** PKCE's S256 pair for [verifier] (RFC 7636: 43 to 128 unreserved characters). */
export function pkceFor(verifier: string): Pkce {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier))
    throw new Error("a PKCE verifier has 43 to 128 unreserved characters");
  return { verifier, challenge: createHash("sha256").update(verifier, "ascii").digest("base64url") };
}

/**
 * The authorization code in the consent's answer (`redirectTo`, the app's redirect with `code` and `state`), or why
 * there is none: the server sent an OAuth error back, the state isn't the one the app sent, or the code is missing.
 */
export function codeFrom(
  redirectTo: string,
  state: string,
): { ok: true; code: string } | { ok: false; problem: string } {
  let url: URL;
  try {
    url = new URL(redirectTo);
  } catch {
    return { ok: false, problem: `the consent sent the browser to "${redirectTo}", which is not a URL` };
  }
  const error = url.searchParams.get("error");
  if (error) return { ok: false, problem: `the consent answered with the OAuth error ${error}` };
  if (`${url.origin}${url.pathname}` !== REDIRECT_URI)
    return {
      ok: false,
      problem: `the consent sent the browser to ${url.origin}${url.pathname}, not the app`,
    };
  if (url.searchParams.get("state") !== state)
    return { ok: false, problem: "the consent's answer has another state than the request" };
  const code = url.searchParams.get("code");
  return code ? { ok: true, code } : { ok: false, problem: "the consent's answer has no code" };
}

/** A `tools/call` request. */
export function toolCall(id: number, tool: string, args: Record<string, unknown>) {
  return { jsonrpc: "2.0", id, method: "tools/call", params: { name: tool, arguments: args } };
}

export type ToolOutcome<T> = { ok: true; value: T } | { ok: false; code: string; message: string };

/** The JSON-RPC message in an answer: the body itself, or the last `data:` event when it streams. */
function rpcMessage(text: string, contentType: string | null): unknown {
  if (contentType?.includes("text/event-stream")) {
    const events = text
      .replace(/\r\n/g, "\n")
      .split("\n\n")
      .map((frame) =>
        frame
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n"),
      )
      .filter((data) => data !== "");
    text = events[events.length - 1] ?? "";
  }
  return JSON.parse(text);
}

/**
 * What a tool call came to: its structured result, or the error code and message of a failed one. A tool's failure is
 * a result with `isError` and the text `CODE: message`; a malformed request is a JSON-RPC error (`RPC_<code>`).
 */
export function parseToolAnswer<T>(text: string, contentType: string | null): ToolOutcome<T> {
  let message: unknown;
  try {
    message = rpcMessage(text, contentType);
  } catch {
    return { ok: false, code: "BAD_RESPONSE", message: `not JSON-RPC: ${text.slice(0, 200)}` };
  }
  const m = message as {
    error?: { code?: number; message?: string };
    result?: { isError?: boolean; content?: { text?: string }[]; structuredContent?: unknown };
  };
  if (m.error) return { ok: false, code: `RPC_${m.error.code ?? "ERROR"}`, message: m.error.message ?? "" };
  if (!m.result) return { ok: false, code: "BAD_RESPONSE", message: `no result: ${text.slice(0, 200)}` };
  if (m.result.isError) {
    const said = m.result.content?.[0]?.text ?? "";
    const coded = /^([A-Z][A-Z0-9_]+):\s*(.*)$/s.exec(said);
    return coded
      ? { ok: false, code: coded[1]!, message: coded[2]! }
      : { ok: false, code: "TOOL_ERROR", message: said };
  }
  if (m.result.structuredContent === undefined)
    return { ok: false, code: "BAD_RESPONSE", message: "a result without structured content" };
  return { ok: true, value: m.result.structuredContent as T };
}

/** Codes of a tool that failed on the server's side: what a 5xx answer would be, though MCP answers 200. */
export function isServerFailure(code: string): boolean {
  return code === "INTERNAL_SERVER_ERROR" || code === "SERVICE_UNAVAILABLE";
}

/** A setup change that the agent proposed: what the proposal and then `confirm_action` came back as. */
export type SetupWrite = {
  tool: string;
  /** Whether the business had taken a booking by then (as far as the bots know). */
  afterBooking: boolean;
  proposed: string | null;
  confirmed: string | null;
};

/** What the run knows about a business that an agent set up (`SimBusiness.agent`). */
export type AgentState = {
  writes: SetupWrite[];
  /** The proposal that is made once the business has taken its first booking, which must wait for approval. */
  afterBooking: "waiting" | "running" | "done";
};

/**
 * What is wrong with a setup change under the approval rule, or null. Before the business's first booking the app
 * confirms it: the proposal is `awaiting_confirmation` and confirming it applies it (`confirmed`). After it the member
 * must approve it: the proposal is `awaiting_approval`, and `confirm_action` leaves it so.
 */
export function setupWriteProblem(w: SetupWrite): string | null {
  const [proposal, confirm] = w.afterBooking
    ? ["awaiting_approval", "awaiting_approval"]
    : ["awaiting_confirmation", "confirmed"];
  const when = w.afterBooking ? "after the first booking" : "before the first booking";
  if (w.proposed !== proposal)
    return `${w.tool} ${when} was proposed ${String(w.proposed)}, expected ${proposal}`;
  if (w.confirmed !== null && w.confirmed !== confirm)
    return `${w.tool} ${when} came back ${w.confirmed} from confirm_action, expected ${confirm}`;
  return null;
}
