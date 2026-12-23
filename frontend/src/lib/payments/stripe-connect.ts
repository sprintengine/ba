/**
 * Stripe Connect: the two ways a business gets a Stripe account, what Stripe's return to the payments page carries, and
 * how connecting ended, in words. Shared by the website and the app (architecture §7).
 */
import type { ConnectExistingOutcome } from "@/lib/api/types";
import { paymentSettings } from "@/lib/copy/settings";

/** The two ways to connect, in the words the owner sees. */
export const CONNECT_PATHS = paymentSettings.choices;

/** What disconnecting means, for the confirmation (an account connected with OAuth, or one we created). */
export function disconnectWarning(businessName: string, oauth: boolean): string {
  return paymentSettings.disconnect.warning(businessName, oauth);
}

export type ConnectMessage = { tone: "success" | "error"; message: string };

/** The outcomes our callback can put in the address (`?stripe=connect_error&reason=`); the rest come from the API. */
const RELAYED = [
  "denied",
  "expired",
  "invalid",
  "failed",
] as const satisfies readonly ConnectExistingOutcome[];

/** What Stripe's return to the payments page carries (`?stripe=…`). */
export type ConnectReturn =
  | { kind: "complete"; code: string; state: string }
  | { kind: "outcome"; outcome: ConnectExistingOutcome; currency: string | null };

/**
 * Stripe's return to the payments page: `stripe=complete&code=&state=` (finish connecting, signed in) or
 * `stripe=connect_error&reason=` (it stopped at Stripe or at our callback). Null for anything else, including the
 * onboarding returns `stripe=return|refresh`, which the status shows by itself.
 */
export function connectReturn(params: URLSearchParams): ConnectReturn | null {
  const stripe = params.get("stripe");
  const code = params.get("code");
  const state = params.get("state");
  if (stripe === "complete" && code && state) return { kind: "complete", code, state };
  if (stripe !== "connect_error") return null;
  // Only the reasons our callback sends: anything else in the address is not believed.
  const reason = params.get("reason");
  const outcome = RELAYED.find((r) => r === reason) ?? "failed";
  return { kind: "outcome", outcome, currency: null };
}

/** How connecting an existing account ended, in words. */
export function connectMessage(
  outcome: ConnectExistingOutcome,
  currency?: string | null,
  businessCurrency?: string,
): ConnectMessage {
  const words = paymentSettings.outcome;
  const error = (message: string): ConnectMessage => ({ tone: "error", message });
  switch (outcome) {
    case "connected":
      return { tone: "success", message: words.connected };
    case "denied":
      return error(words.denied);
    case "expired":
      return error(words.expired);
    case "invalid":
      return error(words.invalid);
    case "forbidden":
      return error(words.forbidden);
    case "already_connected":
      return error(words.alreadyConnected);
    case "account_in_use":
      return error(words.inUse);
    case "currency": {
      const theirs = currency && /^[A-Z]{3}$/.test(currency) ? currency : null;
      return error(words.currency(theirs, businessCurrency));
    }
    default:
      return error(words.failed);
  }
}
