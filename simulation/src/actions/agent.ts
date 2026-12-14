/**
 * Owners who set up through an AI agent (docs/specs/agent-setup.md). A person with no business connects an app to the
 * business MCP server, running the OAuth flow over HTTP as an MCP client does (the consent is given with their normal
 * session, as the consent page does). The app then creates the business and sets it up through the MCP: it takes the
 * drafted services off, sets the opening hours, adds a service and a member of staff, and changes the policies, each
 * as a proposal that it confirms. Once the business has taken its first booking, one more setup proposal must wait for
 * the member's approval. The `agent-setup` invariant checks all of it.
 */
import { ApiError, isApiError } from "@shared/api/client";
import { businessApi } from "@shared/api/business";
import { oauthApi } from "@shared/api/oauth";
import { publicApi } from "@shared/api/public";
import type { AuthorizeRequest, Policies } from "@shared/api/types";
import type { SimIdentity } from "../auth";
import { focus, lastRequest, rawFetch } from "../http";
import {
  codeFrom,
  isServerFailure,
  MCP_PATH,
  parseToolAnswer,
  pkceFor,
  PROTECTED_RESOURCE_PATH,
  PROTOCOL_VERSION,
  REDIRECT_URI,
  SCOPE,
  setupWriteProblem,
  toolCall,
  type AgentState,
  type SetupWrite,
} from "../mcp";
import type { ActionScope, Sim } from "../runtime";
import { loadBusiness, workingZone } from "../setup";
import type { SimBusiness } from "../shadow";
import { addDays, localParts } from "../time";
import { slotsOf } from "./common";

/** How long an access token is used before it is refreshed (they last an hour). */
const REFRESH_AFTER_MS = 50 * 60_000;

/** What the owner tells the app about the business: the words pick the general appointments draft. */
const DESCRIPTION =
  "We take appointments and consultations. A business run by the reliability simulation, set up by its AI agent.";

type TokenAnswer = { access_token: string; refresh_token?: string };
type Proposal = { proposalId: string; status: string };
type Outcome = { proposalId: string; status: string; message: string | null };
type Read<T> = { business: string; summary: string; data: T };

/** Sends a request the website's client can't make; a non-2xx answer or no answer throws an ApiError, as the client does. */
async function send<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await rawFetch(path, init);
  } catch (cause) {
    if (isApiError(cause)) throw cause;
    throw new ApiError(0, "NETWORK_ERROR", String(cause));
  }
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (!response.ok) {
    // Our `{error: {code, message}}`, or OAuth's `{error, error_description}`.
    const body = data as { error?: string | { code?: string; message?: string }; error_description?: string };
    const error = body?.error;
    if (typeof error === "string") throw new ApiError(response.status, error, body.error_description ?? "");
    throw new ApiError(
      response.status,
      error?.code ?? `HTTP_${response.status}`,
      error?.message ?? text.slice(0, 200),
    );
  }
  return data as T;
}

function postForm<T>(path: string, fields: Record<string, string>): Promise<T> {
  return send<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(fields).toString(),
  });
}

/** A connected app: its client id and its tokens for the business MCP. */
export class AgentConnection {
  private ids = 0;

  constructor(
    private readonly sim: Sim,
    readonly clientId: string,
    readonly resource: string,
    private tokens: { access: string; refresh: string | null; at: number },
  ) {}

  /** The access token, refreshed when it is near the end of its hour. */
  private async accessToken(a: ActionScope): Promise<string> {
    if (Date.now() - this.tokens.at < REFRESH_AFTER_MS || !this.tokens.refresh) return this.tokens.access;
    const refreshed = await a.must(
      "refresh the app's token",
      postForm<TokenAnswer>("/v1/oauth/token", {
        grant_type: "refresh_token",
        refresh_token: this.tokens.refresh,
        client_id: this.clientId,
        resource: this.resource,
      }),
    );
    if (refreshed) {
      this.tokens = {
        access: refreshed.access_token,
        refresh: refreshed.refresh_token ?? this.tokens.refresh,
        at: Date.now(),
      };
    }
    return this.tokens.access;
  }

  /**
   * Calls [tool] on the business MCP: its structured result, or an ApiError with the tool's error code. MCP answers a
   * failed tool with 200, so a failure on the server's side is recorded as `no-5xx` here.
   */
  async call<T>(a: ActionScope, tool: string, args: Record<string, unknown> = {}): Promise<T> {
    const token = await this.accessToken(a);
    let response: Response;
    try {
      response = await rawFetch(MCP_PATH, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": PROTOCOL_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(toolCall(++this.ids, tool, args)),
      });
    } catch (cause) {
      throw new ApiError(0, "NETWORK_ERROR", String(cause));
    }
    const requestId = lastRequest()?.requestId;
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(response.status, `HTTP_${response.status}`, text.slice(0, 200));
    }
    const outcome = parseToolAnswer<T>(await response.text(), response.headers.get("Content-Type"));
    this.sim.log.write({
      type: "note",
      note: "mcp",
      tool,
      code: outcome.ok ? null : outcome.code,
      requestId,
    });
    if (outcome.ok) return outcome.value;
    if (isServerFailure(outcome.code)) {
      this.sim.violate(
        "no-5xx",
        `MCP tool ${tool} failed on the server: ${outcome.code} ${outcome.message}`,
        { requestId },
        requestId,
      );
      throw new ApiError(500, outcome.code, outcome.message);
    }
    throw new ApiError(400, outcome.code, outcome.message);
  }
}

/** The apps that set businesses up, for the proposal after the first booking. */
const connections = new WeakMap<SimBusiness, AgentConnection>();

/**
 * Connects a new app to the business MCP as the action's actor, through the OAuth authorization code flow with PKCE.
 * The consent must list no business, since the person has none yet. Null when a step failed (it was recorded).
 */
async function connect(sim: Sim, a: ActionScope): Promise<AgentConnection | null> {
  const registered = await a.must(
    "register the app",
    send<{ client_id: string }>("/v1/oauth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_name: `Simulated agent ${sim.tag}`,
        redirect_uris: [REDIRECT_URI],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
      }),
    }),
  );
  if (!registered) return null;
  const metadata = await a.must(
    "read the resource's metadata",
    send<{ resource: string }>(PROTECTED_RESOURCE_PATH, { headers: { Accept: "application/json" } }),
  );
  if (!metadata) return null;
  const pkce = pkceFor(a.rng.token(64));
  const state = a.rng.token(16);
  const request: AuthorizeRequest = {
    clientId: registered.client_id,
    redirectUri: REDIRECT_URI,
    responseType: "code",
    codeChallenge: pkce.challenge,
    codeChallengeMethod: "S256",
    scope: SCOPE,
    state,
    resource: metadata.resource,
  };
  const consent = await a.must("consent screen", oauthApi.check(request));
  if (!consent) return null;
  if (consent.type !== "consent") {
    sim.violate(
      "agent-setup",
      `the consent screen sent a person with no business back: ${consent.redirectTo}`,
    );
    return null;
  }
  if (consent.audience !== "business" || (consent.businesses ?? []).length > 0) {
    sim.violate(
      "agent-setup",
      `the consent for a person with no business is for ${consent.audience} and lists ${(consent.businesses ?? []).length} businesses`,
    );
  }
  const decided = await a.must("approve the app", oauthApi.decide({ request, approve: true }));
  if (!decided) return null;
  const code = codeFrom(decided.redirectTo, state);
  if (!code.ok) {
    sim.violate("agent-setup", code.problem);
    return null;
  }
  const tokens = await a.must(
    "exchange the code",
    postForm<TokenAnswer>("/v1/oauth/token", {
      grant_type: "authorization_code",
      code: code.code,
      client_id: registered.client_id,
      redirect_uri: REDIRECT_URI,
      code_verifier: pkce.verifier,
      resource: metadata.resource,
    }),
  );
  if (!tokens) return null;
  return new AgentConnection(sim, registered.client_id, metadata.resource, {
    access: tokens.access_token,
    refresh: tokens.refresh_token ?? null,
    at: Date.now(),
  });
}

/** The same intervals on every day of the week, as the MCP's hours tools take them. */
function everyDay(intervals: { start: string; end: string }[]) {
  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({ dayOfWeek, intervals }));
}

/**
 * Sets a business up through the agent as [owner], a person with no business: from connecting the app to a business
 * that customers can book, loaded into the shadow like an onboarding one. Null when a step failed (recorded as a
 * violation, or a harness error).
 */
export async function setUpThroughAgent(
  sim: Sim,
  a: ActionScope,
  key: string,
  n: number,
  owner: SimIdentity,
): Promise<SimBusiness | null> {
  const app = await connect(sim, a);
  if (!app) return null;
  const mine = await a.must(
    "list my businesses",
    app.call<{ businesses: { slug: string }[] }>(a, "list_my_businesses"),
  );
  if (!mine) return null;
  if (mine.businesses.length > 0)
    sim.violate(
      "agent-setup",
      `a new owner's app lists ${mine.businesses.length} businesses before it made one`,
    );

  const zone = workingZone(a.rng, Date.now());
  const created = await a.must(
    "create business",
    app.call<{ business: string; timezone: string }>(a, "create_business", {
      name: `Sim ${sim.tag} Agent ${n}`,
      description: DESCRIPTION,
      country: "IE",
      timezone: zone,
    }),
  );
  if (!created) return null;
  const slug = created.business;
  const business = await a.must("owner reads the new business", businessApi.get(slug));
  if (!business) return null;
  focus(business.id);

  const state: AgentState = { writes: [], afterBooking: "waiting" };
  /** Proposes a setup change and confirms it: true once it is applied. */
  const change = async (tool: string, args: Record<string, unknown>): Promise<boolean> => {
    const w: SetupWrite = { tool, afterBooking: false, proposed: null, confirmed: null };
    state.writes.push(w);
    const proposal = await a.must(
      `propose ${tool}`,
      app.call<Proposal>(a, tool, { business: slug, ...args }),
    );
    if (!proposal) return false;
    w.proposed = proposal.status;
    let message: string | null = null;
    if (proposal.status === "awaiting_confirmation") {
      const done = await a.must(
        `confirm ${tool}`,
        app.call<Outcome>(a, "confirm_action", { proposalId: proposal.proposalId }),
      );
      w.confirmed = done?.status ?? null;
      message = done?.message ?? null;
    }
    const problem = setupWriteProblem(w);
    if (problem)
      sim.violate("agent-setup", message ? `${problem}: ${message}` : problem, { businessId: business.id });
    return w.confirmed === "confirmed";
  };

  // The draft's services come off, so that what customers book is what the agent set up.
  const drafted = await a.must(
    "list services",
    app.call<Read<{ services: { id: string; active: boolean }[] }>>(a, "list_services", { business: slug }),
  );
  if (!drafted) return null;
  for (const s of drafted.data.services.filter((x) => x.active)) {
    if (!(await change("archive_service", { serviceId: s.id }))) return null;
  }
  const resources = await a.must(
    "list resources",
    app.call<Read<{ resources: { id: string; name: string; kind: string; active: boolean }[] }>>(
      a,
      "list_resources",
      { business: slug },
    ),
  );
  if (!resources) return null;
  const person = resources.data.resources.find((r) => r.active && r.kind === "person");
  if (!person) throw new Error(`the draft of ${slug} has no person to give hours and a service to`);
  if (
    !(await change("update_opening_hours", {
      resourceIds: [person.id],
      days: everyDay([{ start: "07:00", end: "21:00" }]),
    }))
  )
    return null;

  const paymentMode = a.rng.pick(["at_venue", "free"] as const);
  const serviceName = `Agent visit ${a.rng.token(3)}`;
  const serviceArgs = {
    name: serviceName,
    description: "Added by the owner's AI agent",
    durationMinutes: a.rng.pick([30, 45]),
    priceCents: paymentMode === "free" ? 0 : a.rng.pick([1500, 3000]),
    paymentMode,
    resourceIds: [person.id],
  };
  if (!(await change("create_service", serviceArgs))) return null;
  const listed = await a.must(
    "list services",
    app.call<Read<{ services: { id: string; name: string; active: boolean }[] }>>(a, "list_services", {
      business: slug,
    }),
  );
  if (!listed) return null;
  const serviceId = listed.data.services.find((s) => s.name === serviceName && s.active)?.id;
  if (!serviceId) {
    sim.violate("agent-setup", `the service ${serviceName} that the agent created is not listed`, {
      businessId: business.id,
    });
    return null;
  }
  const staffName = "Dana";
  const staffHours = everyDay([
    { start: "08:00", end: "13:00" },
    { start: "13:30", end: "20:00" },
  ]);
  if (!(await change("add_staff", { name: staffName, hours: staffHours, serviceIds: [serviceId] })))
    return null;

  const policies = {
    minNoticeMinutes: a.rng.pick([0, 5, 15, 30]),
    maxAdvanceDays: a.rng.pick([7, 14, 30]),
    cancellationNoticeHours: a.rng.pick([0, 1, 2, 24]),
    lateCancellationRefundPercent: a.rng.pick([0, 50, 100]),
    // The shortest hold, so abandoned payments lapse within a short run.
    holdMinutes: 5,
    allowCustomerCancel: true,
    allowCustomerReschedule: true,
  } satisfies Partial<Policies>;
  if (!(await change("update_policies", policies))) return null;

  // Bookable now: the booking page says so, and customers are offered times for the new service.
  const page = await a.must(
    "booking page",
    app.call<Read<{ takingBookings: boolean; missing: string[] }>>(a, "get_booking_page", { business: slug }),
  );
  if (page && !page.data.takingBookings) {
    sim.violate(
      "agent-setup",
      `${slug} is not taking bookings after its setup: ${page.data.missing.join(" ")}`,
      {
        businessId: business.id,
      },
    );
  }
  const today = localParts(Date.now(), created.timezone).date;
  const offered = await a.must(
    "public availability",
    publicApi.availability(slug, { serviceId, from: today, to: addDays(today, 3) }),
  );
  if (offered && slotsOf(offered).length === 0) {
    sim.violate(
      "agent-setup",
      `${slug} offers no time for ${serviceName} from ${today} to ${addDays(today, 3)}`,
      {
        businessId: business.id,
      },
    );
  }

  const now = await a.must("owner reads the business", businessApi.get(business.id));
  if (!now) return null;
  const b = await loadBusiness(now, key, owner, false);
  b.agent = state;
  for (const [field, value] of Object.entries(policies)) {
    const saved = (b.policies as Record<string, unknown>)[field];
    if (saved !== value)
      sim.violate(
        "agent-setup",
        `${slug}'s ${field} is ${String(saved)} after update_policies set ${value}`,
        {
          businessId: b.id,
        },
      );
  }
  const staff = [...b.resources.values()].find((r) => r.name === staffName);
  const service = b.services.get(serviceId);
  if (!staff || !service?.requirements.some((r) => r.resourceIds.includes(staff.id))) {
    sim.violate("agent-setup", `${staffName}, added with ${serviceName}, can't do it`, { businessId: b.id });
  }
  connections.set(b, app);
  return b;
}

/**
 * After the business's first booking, a setup change no longer goes ahead when the app confirms it: the proposal
 * waits for the member's approval, and `confirm_action` leaves it waiting. The proposal is then dropped, so nothing
 * changes either way.
 */
export async function afterFirstBooking(sim: Sim, a: ActionScope, b: SimBusiness): Promise<string> {
  const app = connections.get(b);
  const state = b.agent;
  if (!app || !state) return "skipped";
  try {
    const w: SetupWrite = {
      tool: "update_business_details",
      afterBooking: true,
      proposed: null,
      confirmed: null,
    };
    state.writes.push(w);
    const proposal = await a.must(
      "propose update_business_details",
      app.call<Proposal>(a, "update_business_details", {
        business: b.slug,
        description: `${DESCRIPTION} Now taking bookings.`,
      }),
    );
    if (!proposal) return "failed";
    w.proposed = proposal.status;
    const confirmed = await a.must(
      "confirm update_business_details",
      app.call<Outcome>(a, "confirm_action", { proposalId: proposal.proposalId }),
    );
    w.confirmed = confirmed?.status ?? null;
    const problem = setupWriteProblem(w);
    if (problem) sim.violate("agent-setup", problem, { businessId: b.id });
    if (w.confirmed !== "confirmed") {
      await a.expect(
        "drop the proposal",
        app.call<Outcome>(a, "cancel_action", { proposalId: proposal.proposalId }),
        ["CONFLICT"],
      );
    }
    return problem ? "not_held" : "awaiting_approval";
  } finally {
    state.afterBooking = "done";
  }
}
