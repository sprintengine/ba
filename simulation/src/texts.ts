/**
 * Text reminders (docs/simulation.md, "Text reminders"). With Stripe Checkout, half of the businesses switch texts on
 * when they open: the owner adds a card through Checkout in setup mode, which the payer fills in, with a cap of EUR 1
 * (11 texts), so that runs reach it. Every customer booking carries a phone number. The backend runs with
 * `SMS_SIMULATED=true`, which accepts each text without sending it and records it as Twilio's accepted texts are. The
 * checker then holds the texts to the invariants `texts-only-when-on`, `texts-cap` and `texts-count`.
 */
import { billingApi } from "@shared/api/billing";
import { checkoutSessionId } from "./billing";
import type { ActionScope, Sim } from "./runtime";
import type { SimBusiness } from "./shadow";

/** The share of businesses that switch texts on. */
export const TEXT_SHARE = 0.5;
/** The cap that they set: EUR 1, which is 11 texts at 9 cents. */
export const TEXT_CAP_CENTS = 100;
/** What a text costs (docs/specs/sms.md S7). */
export const TEXT_CENTS = 9;

/**
 * A phone number for a customer, the same one each time. The numbers come from the UK regulator's range that is kept
 * for fiction (+44 7700 900000 to 900999), which is never given to a real subscriber. Ordinary Irish mobile numbers
 * belong to real people, and a server with real Twilio set up would text them.
 */
export function simPhone(email: string): string {
  let hash = 0;
  for (const c of email) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return `+447700900${String(hash % 1000).padStart(3, "0")}`;
}

/** What happened to texts in the run, for the report. */
export class TextCoverage {
  readonly on: string[] = [];
  readonly failures: string[] = [];
  off: string | null = null;

  summary(): string {
    if (this.on.length === 0)
      return `Text reminders: no business switched them on${this.off ? `, because ${this.off}` : ""}.`;
    const failed = this.failures.length > 0 ? ` Failed: ${this.failures.join("; ")}.` : "";
    return `Text reminders: switched on with a card through Checkout for ${this.on.join(", ")}.${failed}`;
  }
}

/**
 * When a business opens, a share of them switch texts on: the owner starts Checkout in setup mode, the payer saves the
 * test card, and the return from Checkout confirms it. Runs as the owner.
 */
export async function switchOnTexts(sim: Sim, a: ActionScope, b: SimBusiness): Promise<string> {
  if (!a.rng.chance(TEXT_SHARE)) return "off";
  const settings = await a.must("text settings", billingApi.sms(b.id));
  if (!settings) return "unreadable";
  if (!settings.available) {
    sim.texts.off = "the server can't send texts (it needs SMS_SIMULATED or Twilio, and Stripe)";
    return "unavailable";
  }
  const checkout = await a.must(
    "text card checkout",
    billingApi.smsCard(b.id, {
      capCents: TEXT_CAP_CENTS,
      returnUrl: `${sim.options.appUrl}/dashboard/${b.slug}/settings/billing`,
    }),
  );
  if (!checkout) return "checkout_refused";
  const sessionId = checkoutSessionId(checkout.url);
  const saved = await sim.payer.saveCard(checkout.url);
  if (saved !== "paid" || !sessionId) {
    sim.texts.failures.push(`${b.key}: the card ${sessionId ? "wasn't saved" : "link names no session"}`);
    return "not_saved";
  }
  const confirmed = await a.must("text card confirm", billingApi.confirmSmsCard(b.id, sessionId));
  if (!confirmed?.enabled) {
    sim.texts.failures.push(`${b.key}: texts aren't on after the card was saved`);
    return "not_on";
  }
  b.texts = true;
  sim.texts.on.push(b.key);
  sim.log.write({ type: "note", note: "texts", key: b.key, id: b.id });
  return "on";
}

/**
 * `texts-count` for one business, as its owner reads `GET /sms`: this month's count lies between the texts recorded
 * before and after the read, and the cost is 9 cents for each.
 */
export function textCountProblem(
  read: { textsThisMonth: number; centsThisMonth: number },
  before: number,
  after: number,
): string | null {
  if (read.textsThisMonth < before || read.textsThisMonth > after)
    return `the owner sees ${read.textsThisMonth} texts this month, but ${before} to ${after} are recorded`;
  if (read.centsThisMonth !== read.textsThisMonth * TEXT_CENTS)
    return `${read.textsThisMonth} texts are shown as costing ${read.centsThisMonth} cents`;
  return null;
}
