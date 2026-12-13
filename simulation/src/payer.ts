/**
 * How bots pay for a held booking. The seam is `Payer`:
 *
 * - `dev` (phase 1): the development payment provider's checkout (`/dev/checkout/{paymentId}`), completed through
 *   `POST /v1/public/dev-payments/{paymentId}/complete` with `succeeded` or `cancelled`, as its page does.
 * - `stripe-checkout` (staging): real Stripe Checkout in test mode, driven by Playwright with the 4242 test card, for a
 *   share of paid bookings (`--stripe-share`); the others are abandoned (their hold lapses) or cancelled. Stripe then
 *   confirms through its webhook, so the booking is confirmed a little after the redirect. It needs Playwright's
 *   Chromium (`npx playwright install chromium`) and Stripe test keys on a staging-mode backend, which
 *   `scripts/simulation-stripe.sh` sets up in containers.
 */
import { publicApi } from "@shared/api/public";
import type { Rng } from "./rng";

export type PayResult = "paid" | "cancelled" | "unsupported";

export interface Payer {
  readonly name: string;
  /** Whether a paid booking is confirmed by the time the checkout returns (else a webhook confirms it later). */
  readonly confirmsAtOnce: boolean;
  /** The shortest hold the provider allows (the backend lengthens shorter ones to it). */
  readonly minHoldMinutes: number;
  /** Whether this bot pays this checkout (the rest are abandoned or cancelled). */
  willPay(rng: Rng): boolean;
  /** Pays (or, with `cancel`, backs out of) the checkout at [checkoutUrl]. */
  complete(checkoutUrl: string, outcome: "succeeded" | "cancelled"): Promise<PayResult>;
  /** Pays the subscription checkout at [checkoutUrl] (a paid plan; Stripe only). */
  subscribe(checkoutUrl: string): Promise<PayResult>;
  /** Saves the test card at the setup checkout at [checkoutUrl] (the card for texts; Stripe only). */
  saveCard(checkoutUrl: string): Promise<PayResult>;
  close(): Promise<void>;
}

/** The payment id in a dev checkout link (`.../dev/checkout/{paymentId}`), or null for any other link. */
export function devPaymentId(checkoutUrl: string): string | null {
  const match = /\/dev\/checkout\/([0-9a-f-]{36})/i.exec(checkoutUrl);
  return match?.[1] ?? null;
}

export class DevPayer implements Payer {
  readonly name = "dev";
  readonly confirmsAtOnce = true;
  readonly minHoldMinutes = 0;
  willPay(rng: Rng): boolean {
    return rng.chance(0.75);
  }
  async complete(checkoutUrl: string, outcome: "succeeded" | "cancelled"): Promise<PayResult> {
    const paymentId = devPaymentId(checkoutUrl);
    if (!paymentId) return "unsupported";
    await publicApi.completeDevPayment(paymentId, outcome);
    return outcome === "succeeded" ? "paid" : "cancelled";
  }
  subscribe(): Promise<PayResult> {
    return Promise.resolve("unsupported");
  }
  saveCard(): Promise<PayResult> {
    return Promise.resolve("unsupported");
  }
  async close() {}
}

type Browser = {
  newPage(): Promise<PlaywrightPage>;
  close(): Promise<void>;
};
type PlaywrightLocator = {
  fill(v: string): Promise<void>;
  click(options?: { force?: boolean }): Promise<void>;
  first(): PlaywrightLocator;
  count(): Promise<number>;
  isEditable(): Promise<boolean>;
  isVisible(): Promise<boolean>;
  isChecked(): Promise<boolean>;
  uncheck(): Promise<void>;
  selectOption(value: string): Promise<unknown>;
};
type PlaywrightFrame = {
  locator(selector: string): PlaywrightLocator;
  getByText(text: string, opts?: { exact?: boolean }): PlaywrightLocator;
};
type PlaywrightPage = {
  goto(url: string, opts?: { waitUntil?: string; timeout?: number }): Promise<unknown>;
  frames(): PlaywrightFrame[];
  waitForURL(test: (url: URL) => boolean, opts?: { timeout?: number; waitUntil?: string }): Promise<void>;
  screenshot(opts: { path: string; fullPage?: boolean }): Promise<unknown>;
  close(): Promise<void>;
};

/** Where a failed checkout's screenshot goes (`SIM_SCREENSHOT_DIR`), so a failure in CI can be seen. Unset: none. */
let failedShots = 0;
async function screenshotFailure(page: PlaywrightPage) {
  const dir = process.env.SIM_SCREENSHOT_DIR;
  if (!dir || failedShots >= 5) return;
  failedShots++;
  await page
    .screenshot({ path: `${dir}/checkout-failure-${failedShots}.png`, fullPage: true })
    .catch(() => {});
}

/** Stripe's test card that always succeeds. */
const TEST_CARD = { number: "4242 4242 4242 4242", expiry: "12 / 34", cvc: "424", name: "Sim Customer" };

/**
 * The fields of Stripe's hosted Checkout page. Older pages have the form in the page itself; newer ones have it in an
 * Elements frame, with the card's fields behind a "Card" choice. Each selector names both.
 */
const FIELDS = {
  email: "#email, #linkAuthentication-emailInput",
  number: "#cardNumber, #payment-numberInput",
  expiry: "#cardExpiry, #payment-expiryInput",
  cvc: "#cardCvc, #payment-cvcInput",
  name: "#billingName, #payment-nameInput",
  country: "#billingCountry, #payment-countryInput",
  postalCode: "#billingPostalCode, #payment-postalCodeInput",
  saveForLater: "#enableStripePass, #payment-linkOptInInput",
  submit: '[data-testid="hosted-payment-submit-button"], [data-testid="payment-form-submit-button"]',
};

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The frame (the page's own or an Elements frame) that holds the payment form, once it has loaded. */
async function formFrame(page: PlaywrightPage, timeoutMs = 60_000): Promise<PlaywrightFrame> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    for (const frame of page.frames()) {
      if (
        (await frame
          .locator(FIELDS.submit)
          .count()
          .catch(() => 0)) > 0
      )
        return frame;
    }
    if (Date.now() > deadline) throw new Error("Stripe's Checkout page showed no payment form within 60 s");
    await pause(500);
  }
}

export class StripeCheckoutPayer implements Payer {
  readonly name = "stripe-checkout";
  readonly confirmsAtOnce = false;
  // The backend's StripePaymentProvider.MIN_HOLD_MINUTES.
  readonly minHoldMinutes = 31;
  private browser: Browser | null = null;

  constructor(private readonly share: number) {}

  willPay(rng: Rng): boolean {
    return rng.chance(this.share);
  }

  private async launch(): Promise<Browser> {
    if (this.browser) return this.browser;
    let chromium: { launch(opts: { headless: boolean }): Promise<Browser> };
    try {
      // Optional: only staging runs that pay through Stripe need Playwright.
      const name: string = "playwright";
      ({ chromium } = (await import(/* @vite-ignore */ name)) as { chromium: typeof chromium });
    } catch {
      throw new Error(
        "--payments stripe-checkout needs Playwright and Chromium: npm ci && npx playwright install chromium",
      );
    }
    this.browser = await chromium.launch({ headless: true });
    return this.browser;
  }

  async complete(checkoutUrl: string, outcome: "succeeded" | "cancelled"): Promise<PayResult> {
    if (outcome === "cancelled") return "cancelled"; // Abandoning a Stripe checkout is not paying it: the hold lapses.
    // Back on our manage page (`?payment=succeeded`) once Stripe has taken the payment.
    return this.pay(checkoutUrl, (url) => url.searchParams.get("payment") === "succeeded");
  }

  async subscribe(checkoutUrl: string): Promise<PayResult> {
    // Back on the billing settings (`?billing=success`) once Stripe has started the subscription.
    return this.pay(checkoutUrl, (url) => url.searchParams.get("billing") === "success");
  }

  async saveCard(checkoutUrl: string): Promise<PayResult> {
    // Back on the billing settings (`?texts=success`) once Stripe has saved the card. Setup mode takes no money.
    return this.pay(checkoutUrl, (url) => url.searchParams.get("texts") === "success");
  }

  /** Fills Stripe's hosted page with the test card and waits to be sent back to where [done] says. */
  private async pay(checkoutUrl: string, done: (url: URL) => boolean): Promise<PayResult> {
    const browser = await this.launch();
    const page = await browser.newPage();
    try {
      await page.goto(checkoutUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
      const form = await formFrame(page);
      // A page for a known customer may show their email as text rather than as a field.
      const email = form.locator(FIELDS.email).first();
      if ((await email.count()) > 0 && (await email.isEditable()))
        await email.fill(`sim+${Date.now()}@example.test`);
      const number = form.locator(FIELDS.number).first();
      // With several payment methods on offer (from Ireland, for one), the card choice is an accordion whose button
      // covers the "Card" label. Playwright then refuses to click the label, so the click is forced: it lands on the
      // button, which opens the card's fields.
      if (!(await number.isVisible()))
        await form.getByText("Card", { exact: true }).first().click({ force: true });
      await number.fill(TEST_CARD.number);
      await form.locator(FIELDS.expiry).first().fill(TEST_CARD.expiry);
      await form.locator(FIELDS.cvc).first().fill(TEST_CARD.cvc);
      await form.locator(FIELDS.name).first().fill(TEST_CARD.name);
      // Stripe picks the billing country from where the browser is. From some places (GitHub's runners are in the US)
      // it then asks for a postcode and ticks "save my information", which wants a phone number. The payer always
      // bills Ireland, fills the postcode if one is still asked for, and doesn't save anything.
      const country = form.locator(FIELDS.country).first();
      if ((await country.count()) > 0) await country.selectOption("IE");
      const postalCode = form.locator(FIELDS.postalCode).first();
      if ((await postalCode.count()) > 0 && (await postalCode.isVisible())) await postalCode.fill("D02 X285");
      const save = form.locator(FIELDS.saveForLater).first();
      if ((await save.count()) > 0 && (await save.isChecked())) await save.uncheck();
      await form.locator(FIELDS.submit).first().click();
      await page.waitForURL(done, { timeout: 90_000, waitUntil: "commit" });
      return "paid";
    } catch (error) {
      await screenshotFailure(page);
      throw error;
    } finally {
      await page.close();
    }
  }

  async close() {
    await this.browser?.close();
    this.browser = null;
  }
}

export function payerFor(mode: "dev" | "stripe-checkout", stripeShare: number): Payer {
  return mode === "dev" ? new DevPayer() : new StripeCheckoutPayer(stripeShare);
}
