/** API types: Health, payments, billing. Import them from `@/lib/api/types`. */
import type { ManagedBooking, Payment } from "./bookings";
import type { PublicBusiness } from "./business";
import type { PaidPlan, Plan } from "./common";

/** `GET /health` (503 with `database: "unavailable"` when the DB is down). */
export type Health = { status: "ok"; database: "ok" | "unavailable" };

export type CheckoutUrl = { checkoutUrl: string };
export type UrlResponse = { url: string };
export type RedirectUrl = { redirectUrl: string };
export type ReturnUrlInput = { returnUrl: string };

export type DevPaymentOutcome = "succeeded" | "cancelled";

/** `GET /public/dev-payments/{paymentId}` (development only). Shape is a best guess from §6.1. */
export type DevPaymentInfo = { payment: Payment; booking: ManagedBooking; business: PublicBusiness };

export type PaymentProviderName = "stripe" | "dev" | "none";

/** How connecting an existing Stripe account ended (`POST /payments/connect/existing/complete`, or Stripe's return). */
export type ConnectExistingOutcome =
  | "connected"
  | "denied"
  | "expired"
  | "invalid"
  | "forbidden"
  | "already_connected"
  | "account_in_use"
  | "currency"
  | "failed";

/** `POST /payments/connect/existing/complete` */
export type ConnectExistingInput = { state: string; code: string };
export type ConnectExistingResult = { outcome: ConnectExistingOutcome; currency: string | null };

/** How a Stripe account was linked: created through our onboarding, or an existing account connected with OAuth. */
export type StripeConnectMethod = "created" | "oauth";

/** `GET /payments/status` */
export type PaymentsStatus = {
  provider: PaymentProviderName;
  connected: boolean;
  chargesEnabled: boolean;
  detailsSubmitted: boolean;
  connectMethod: StripeConnectMethod | null;
  /** Whether "I already have a Stripe account" is offered (the server has a Connect client id). */
  canConnectExisting: boolean;
  accountId: string | null;
  /** The account's name in Stripe, when Stripe could be asked. */
  accountName: string | null;
};

/** Price list entry in `BillingInfo.prices` (§6.8 elides it; mirrors the backend, which includes "free"). */
export type BillingPrice = {
  plan: Plan;
  name?: string;
  amountCents: number;
  currency: string;
  interval: "month" | "year";
  features?: string[];
};

/** `GET /billing` */
export type BillingInfo = {
  plan: Plan;
  /** Subscription status (Stripe-style, e.g. `active`, `past_due`, `canceled`). */
  status: string;
  usage: {
    bookingsThisMonth: number;
    /**
     * Bookings a month that the plan includes. For the rest of a month in which the business moved to a lower plan,
     * the higher plan's (docs/specs/pricing.md P13).
     */
    limit: number;
    /** Bookings this month past a paid plan's limit (0 on Free, which refuses them), and what they cost (P8, P9). */
    extraBookings: number;
    extraCents: number;
    /** The next plan up when it would cost no more than this plan and its extra bookings (P11). */
    betterPlan: Plan | null;
  };
  prices: BillingPrice[];
  /** The beta offer is on: a paid plan started now is 50% off for its first 12 months (P17). */
  betaOffer: boolean;
};

/** `GET /v1/public/beta`: whether the beta is on (docs/specs/pricing.md P18). */
export type BetaInfo = { beta: boolean };

/** `POST /billing/checkout` */
export type BillingCheckoutInput = { plan: PaidPlan; returnUrl: string };

/** `GET /sms`: text reminders, the card that pays for them and this month's texts (docs/specs/sms.md). */
export type SmsSettings = {
  /** This server can send texts and save cards. */
  available: boolean;
  enabled: boolean;
  /** The most that texts may cost in a calendar month. */
  capCents: number;
  card: { brand: string | null; last4: string | null } | null;
  /** A payment for texts failed, so texts are stopped until the card is fixed. */
  paymentFailed: boolean;
  /** What each text costs. */
  priceCents: number;
  textsThisMonth: number;
  centsThisMonth: number;
};

/** `POST /sms/card`: Checkout in setup mode for the card. The cap applies once the card is saved. */
export type SmsCardInput = { capCents: number; returnUrl: string };

/** `PATCH /sms` */
export type SmsUpdateInput = { enabled: boolean; capCents: number };
