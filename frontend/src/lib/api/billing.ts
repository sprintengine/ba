import { api } from "./client";
import { businessPath } from "./paths";
import type { RequestOptions } from "./client";
import type {
  BetaInfo,
  BillingCheckoutInput,
  BillingInfo,
  ReturnUrlInput,
  SmsCardInput,
  SmsSettings,
  SmsUpdateInput,
  UrlResponse,
} from "./types";

/** Platform subscription billing (§6.8). Owner only. */
export const billingApi = {
  get: (businessId: string): Promise<BillingInfo> =>
    api.get<BillingInfo>(businessPath(businessId, "/billing")),

  /** Stripe Checkout (subscription) URL. */
  checkout: (businessId: string, body: BillingCheckoutInput): Promise<UrlResponse> =>
    api.post<UrlResponse>(businessPath(businessId, "/billing/checkout"), body),

  /** Stripe Billing Portal URL. */
  portal: (businessId: string, body: ReturnUrlInput): Promise<UrlResponse> =>
    api.post<UrlResponse>(businessPath(businessId, "/billing/portal"), body),

  /** Text reminders (docs/specs/sms.md). */
  sms: (businessId: string): Promise<SmsSettings> => api.get<SmsSettings>(businessPath(businessId, "/sms")),

  /** Stripe Checkout (setup mode) URL for the card that pays for texts. */
  smsCard: (businessId: string, body: SmsCardInput): Promise<UrlResponse> =>
    api.post<UrlResponse>(businessPath(businessId, "/sms/card"), body),

  /** Saves the card from a finished setup session, on the return from Checkout. */
  confirmSmsCard: (businessId: string, sessionId: string): Promise<SmsSettings> =>
    api.post<SmsSettings>(businessPath(businessId, "/sms/card/confirm"), { sessionId }),

  updateSms: (businessId: string, body: SmsUpdateInput): Promise<SmsSettings> =>
    api.patch<SmsSettings>(businessPath(businessId, "/sms"), body),

  /** Public: whether the beta is on, for the beta pill and offer. */
  beta: (options?: Pick<RequestOptions, "signal">): Promise<BetaInfo> =>
    api.get<BetaInfo>("/v1/public/beta", undefined, options),
};
