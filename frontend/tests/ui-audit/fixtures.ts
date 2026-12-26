import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { request, type APIRequestContext } from "@playwright/test";
import { CUSTOMER, OWNER, authHeader } from "../e2e/dashboard-helpers";

/** Where the audit writes its screenshots and measurements (git-ignored). */
export const OUT = path.resolve(process.cwd(), process.env.UI_AUDIT_OUT ?? "ui-audit");
const FIXTURES = path.join(OUT, "fixtures.json");

const SLUG = "lumen-physio";
const REDIRECT = "http://127.0.0.1:43219/callback";

/** The addresses of screens that only exist for something in the database: a booking, a request, a consent. */
export type Fixtures = {
  customerId: string;
  /** A guest's booking, confirmed; and one that waits for its payment, with its test checkout. */
  managePath: string;
  heldPath: string;
  checkoutPath: string;
  /** An AI app's consent page, for a customer and for an owner. */
  consentPath: string;
  businessConsentPath: string;
  /** A change that an AI app asked for and that waits for its person. */
  approvalPath: string;
  businessApprovalPath: string;
};

export const fixtures = () => JSON.parse(readFileSync(FIXTURES, "utf8")) as Fixtures;

async function json<T>(res: Awaited<ReturnType<APIRequestContext["get"]>>): Promise<T> {
  if (!res.ok())
    throw new Error(`${res.url()} answered ${res.status()}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

type Service = { id: string; name: string; options: { id: string }[]; questions?: { id: string }[] };

/** Books the first free time of [name] at [slug] as a guest. */
async function book(api: APIRequestContext, slug: string, name: RegExp) {
  const services = await json<Service[]>(await api.get(`/api/v1/public/businesses/${slug}/services`));
  const service = services.find((s) => name.test(s.name));
  if (!service) throw new Error(`no service like ${name} at ${slug}`);
  const optionId = service.options[0]?.id ?? null;
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const availability = await json<{ days: { slots: { start: string }[] }[] }>(
    await api.get(`/api/v1/public/businesses/${slug}/availability`, {
      params: { serviceId: service.id, from: day(3), to: day(14), ...(optionId ? { optionId } : {}) },
    }),
  );
  const start = availability.days.flatMap((d) => d.slots)[0]?.start;
  if (!start) throw new Error(`no free time for ${service.name} at ${slug}`);
  return json<{ manageToken: string; next: { checkoutUrl: string | null } }>(
    await api.post(`/api/v1/public/businesses/${slug}/bookings`, {
      headers: { "Idempotency-Key": randomBytes(16).toString("hex") },
      data: {
        serviceId: service.id,
        optionId,
        addonIds: [],
        groupId: null,
        resourceId: null,
        start,
        customer: { name: "Riley Example", email: "riley@example.test", phone: "+353875550199" },
        answers: Object.fromEntries((service.questions ?? []).map((q) => [q.id, "No"])),
        customerNotes: null,
      },
    }),
  );
}

/** Connects an AI app to one of the MCP servers and returns its consent page and a way to call its tools. */
async function connectApp(api: APIRequestContext, origin: string, audience: "customer" | "business") {
  const person = audience === "business" ? OWNER : CUSTOMER;
  const verifier = randomBytes(40).toString("base64url");
  const resource = `${origin}/mcp${audience === "business" ? "/business" : ""}`;
  const { client_id: clientId } = await json<{ client_id: string }>(
    await api.post("/api/v1/oauth/register", {
      data: {
        client_name: "Example Assistant",
        redirect_uris: [REDIRECT],
        token_endpoint_auth_method: "none",
      },
    }),
  );
  const ask = {
    clientId,
    redirectUri: REDIRECT,
    responseType: "code",
    codeChallenge: createHash("sha256").update(verifier).digest("base64url"),
    codeChallengeMethod: "S256",
    scope:
      audience === "business"
        ? "business:read business:write"
        : "bookings:read bookings:write marketplace:read",
    state: "audit",
    resource,
  };
  const consent = new URLSearchParams({
    response_type: ask.responseType,
    client_id: clientId,
    redirect_uri: REDIRECT,
    code_challenge: ask.codeChallenge,
    code_challenge_method: ask.codeChallengeMethod,
    scope: ask.scope,
    state: ask.state,
    resource,
  });
  const { redirectTo } = await json<{ redirectTo: string }>(
    await api.post("/api/v1/oauth/authorize", {
      headers: authHeader(person),
      data: { request: ask, approve: true },
    }),
  );
  const { access_token: token } = await json<{ access_token: string }>(
    await api.post("/api/v1/oauth/token", {
      form: {
        grant_type: "authorization_code",
        code: new URL(redirectTo).searchParams.get("code") ?? "",
        client_id: clientId,
        redirect_uri: REDIRECT,
        code_verifier: verifier,
        resource,
      },
    }),
  );
  const call = async (name: string, args: object) => {
    const body = await json<{
      result: { isError?: boolean; content: unknown; structuredContent: { proposalId: string } };
    }>(
      await api.post(new URL(resource).pathname, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": "2025-11-25",
        },
        data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
      }),
    );
    if (body.result.isError) throw new Error(`${name}: ${JSON.stringify(body.result.content)}`);
    return body.result.structuredContent;
  };
  return { consentPath: `/oauth/authorize?${consent}`, call };
}

/** Whether an earlier run's bookings and requests still work (requests lapse after a day; a new database has none). */
async function reusable(api: APIRequestContext) {
  if (!existsSync(FIXTURES) || Date.now() - statSync(FIXTURES).birthtimeMs > 12 * 3_600_000) return false;
  return (await api.get(`/api/v1/public${fixtures().managePath}`)).ok();
}

export default async function prepare() {
  const origin = process.env.E2E_BASE_URL ?? "http://localhost:3002";
  const api = await request.newContext({ baseURL: origin });
  // A run of some screens or views (`-- -g calendar`, `-- --project=phone-light`) keeps the others' results; a full one
  // starts clean.
  if (!process.argv.some((a) => a === "-g" || a.startsWith("--grep") || a.startsWith("--project"))) {
    rmSync(path.join(OUT, "shots"), { recursive: true, force: true });
    rmSync(path.join(OUT, "results"), { recursive: true, force: true });
  }
  mkdirSync(path.join(OUT, "shots"), { recursive: true });
  mkdirSync(path.join(OUT, "results"), { recursive: true });

  // An unpaid booking lapses within the half hour, so every run makes its own.
  const held = await book(api, "gleam-car-wash", /Exterior/);
  const unpaid = {
    heldPath: `/manage/${held.manageToken}`,
    checkoutPath: new URL(held.next.checkoutUrl ?? "/", origin).pathname,
  };
  if (await reusable(api)) {
    writeFileSync(FIXTURES, JSON.stringify({ ...fixtures(), ...unpaid }, null, 2));
    return api.dispose();
  }

  const owner = { headers: authHeader(OWNER) };
  const business = await json<{ id: string }>(await api.get(`/api/v1/businesses/${SLUG}`, owner));
  const customers = await json<{ items: { id: string; bookingCount: number }[] }>(
    await api.get(`/api/v1/businesses/${business.id}/customers`, owner),
  );
  const regular = customers.items.toSorted((a, b) => b.bookingCount - a.bookingCount)[0]!;
  const mine = await json<{ upcoming: { id: string; canCancel: boolean }[] }>(
    await api.get("/api/v1/me/bookings", { headers: authHeader(CUSTOMER) }),
  );
  const bookings = await json<{ items: { id: string; status: string; start: string }[] }>(
    await api.get(`/api/v1/businesses/${business.id}/bookings`, {
      ...owner,
      params: { from: new Date().toISOString().slice(0, 10), status: "confirmed" },
    }),
  );

  const confirmed = await book(api, "meadowbrook-practice", /./);
  const forCustomer = await connectApp(api, origin, "customer");
  const forBusiness = await connectApp(api, origin, "business");
  const asked = await forCustomer.call("cancel_booking", { bookingId: mine.upcoming[0]!.id });
  const proposed = await forBusiness.call("cancel_bookings", {
    business: SLUG,
    bookingIds: [bookings.items.at(-1)!.id],
    reason: null,
    refund: "policy",
    notifyCustomer: true,
  });

  const found: Fixtures = {
    customerId: regular.id,
    managePath: `/manage/${confirmed.manageToken}`,
    ...unpaid,
    consentPath: forCustomer.consentPath,
    businessConsentPath: forBusiness.consentPath,
    approvalPath: `/my/approvals/${asked.proposalId}`,
    businessApprovalPath: `/dashboard/${SLUG}/approvals/${proposed.proposalId}`,
  };
  writeFileSync(FIXTURES, JSON.stringify(found, null, 2));
  await api.dispose();
}
