"use client";

import { useQuery } from "@tanstack/react-query";
import { billingApi } from "../billing";
import { qk } from "../query-keys";
import type {
  BetaInfo,
  BillingCheckoutInput,
  BillingInfo,
  ReturnUrlInput,
  SmsCardInput,
  SmsSettings,
  SmsUpdateInput,
  UrlResponse,
} from "../types";
import { enabledWhen, useApiMutation, type MutationOptions, type QueryOptions } from "./shared";

/** Whether the beta is on (public; the beta pill and offer come and go with the beta coupon). Rarely changes. */
export function useBeta(options?: QueryOptions<BetaInfo>) {
  return useQuery({
    staleTime: 30 * 60_000,
    ...options,
    queryKey: qk.public.beta(),
    queryFn: ({ signal }) => billingApi.beta({ signal }),
  });
}

/** Owner only. */
export function useBilling(businessId: string, options?: QueryOptions<BillingInfo>) {
  return useQuery({
    ...options,
    queryKey: qk.business(businessId).billing(),
    queryFn: () => billingApi.get(businessId),
    enabled: enabledWhen(!!businessId, options),
  });
}

/** Owner only. Resolves with a Stripe Checkout URL — redirect the browser to `url`. */
export function useBillingCheckout(
  businessId: string,
  options?: MutationOptions<UrlResponse, BillingCheckoutInput>,
) {
  return useApiMutation(
    (input: BillingCheckoutInput) => billingApi.checkout(businessId, input),
    undefined,
    options,
  );
}

/** Owner only. Resolves with a Stripe Billing Portal URL — redirect the browser to `url`. */
export function useBillingPortal(businessId: string, options?: MutationOptions<UrlResponse, ReturnUrlInput>) {
  return useApiMutation((input: ReturnUrlInput) => billingApi.portal(businessId, input), undefined, options);
}

/** Owner only. Text reminders, the card and this month's texts. */
export function useSms(businessId: string, options?: QueryOptions<SmsSettings>) {
  return useQuery({
    ...options,
    queryKey: qk.business(businessId).sms(),
    queryFn: () => billingApi.sms(businessId),
    enabled: enabledWhen(!!businessId, options),
  });
}

/** Owner only. Resolves with a Stripe Checkout URL for the card. Redirect the browser to `url`. */
export function useSmsCard(businessId: string, options?: MutationOptions<UrlResponse, SmsCardInput>) {
  return useApiMutation((input: SmsCardInput) => billingApi.smsCard(businessId, input), undefined, options);
}

/** Owner only. Saves the card from the setup session that Checkout returned with. */
export function useConfirmSmsCard(businessId: string, options?: MutationOptions<SmsSettings, string>) {
  return useApiMutation(
    (sessionId: string) => billingApi.confirmSmsCard(businessId, sessionId),
    (qc, data) => qc.setQueryData(qk.business(businessId).sms(), data),
    options,
  );
}

/** Owner only. Switches texts on or off and sets the cap. */
export function useUpdateSms(businessId: string, options?: MutationOptions<SmsSettings, SmsUpdateInput>) {
  return useApiMutation(
    (input: SmsUpdateInput) => billingApi.updateSms(businessId, input),
    (qc, data) => qc.setQueryData(qk.business(businessId).sms(), data),
    options,
  );
}
