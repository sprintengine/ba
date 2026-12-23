/** Settings → Policies: the zod schema and the plain-language cancellation summary. */
import * as z from "zod";
import type { Policies } from "@/lib/api/types";
import { bookingRules } from "@/lib/copy/settings";
import { POLICY_LIMITS as L } from "@/lib/validation/limits";

const { errors } = bookingRules;
const { summary } = bookingRules.cancelling;

export const policiesSchema = z.object({
  minNoticeMinutes: z.number().int().min(L.minNoticeMinutes.min).max(L.minNoticeMinutes.max),
  maxAdvanceDays: z
    .number({ error: errors.days })
    .int()
    .min(L.maxAdvanceDays.min, errors.daysMin)
    .max(L.maxAdvanceDays.max, errors.daysMax),
  cancellationNoticeHours: z
    .number({ error: errors.hours })
    .int()
    .min(L.cancellationNoticeHours.min)
    .max(L.cancellationNoticeHours.max),
  lateCancellationRefundPercent: z
    .number()
    .int()
    .min(L.lateCancellationRefundPercent.min)
    .max(L.lateCancellationRefundPercent.max),
  allowCustomerCancel: z.boolean(),
  allowCustomerReschedule: z.boolean(),
  holdMinutes: z
    .number({ error: errors.minutes })
    .int()
    .min(L.holdMinutes.min, errors.minutesMin)
    .max(L.holdMinutes.max),
  requireCustomerPhone: z.boolean(),
  nextAvailableOnly: z.boolean(),
});

/** One-line summary of the cancellation policy in plain language. */
export function policySummary(
  p: Pick<Policies, "allowCustomerCancel" | "cancellationNoticeHours" | "lateCancellationRefundPercent">,
  customers: string,
): string {
  if (!p.allowCustomerCancel) return summary.notOnline(customers);
  const late =
    p.lateCancellationRefundPercent === 0
      ? summary.lateNone
      : p.lateCancellationRefundPercent === 100
        ? summary.lateFull
        : summary.latePart(p.lateCancellationRefundPercent);
  if (p.cancellationNoticeHours === 0) return summary.anyTime(customers);
  return summary.upTo(customers, p.cancellationNoticeHours, late);
}
