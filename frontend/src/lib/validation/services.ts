/**
 * What's wrong with a service's deposit, if anything. One rule for the dashboard's service editor and onboarding,
 * mirroring the backend's `validateDeposit` (ServiceModels.kt, which `SetupValidation` also runs): in deposit mode a
 * deposit above zero and at most the service's own price (its base price, whatever its options cost); in other modes
 * no negative deposit.
 */
import { formErrors } from "@/lib/copy/shared";
export function depositProblem(s: {
  paymentMode: string;
  priceCents: number;
  depositCents: number | null;
}): string | null {
  if (s.paymentMode !== "deposit") {
    return s.depositCents !== null && s.depositCents < 0 ? formErrors.deposit.negative : null;
  }
  if (s.depositCents === null || s.depositCents <= 0) return formErrors.deposit.missing;
  if (s.depositCents > s.priceCents) return formErrors.deposit.tooHigh;
  return null;
}
