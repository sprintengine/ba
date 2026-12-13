/**
 * The claims that the website makes in more than one place, so that they stay the same everywhere
 * (docs/specs/website.md).
 */

/** What Stripe charges for a standard European card (W6). Check it against Stripe's page when it changes. */
export const STRIPE_EEA_CARD_FEE = "1.5% + €0.25";

/** Stripe's pricing page for Ireland (W6). */
export const STRIPE_PRICING_URL = "https://stripe.com/ie/pricing";

/** Where bookings and customer data are kept (W10). */
export const EU_STORAGE = "Your bookings and customer data are stored in the EU";
