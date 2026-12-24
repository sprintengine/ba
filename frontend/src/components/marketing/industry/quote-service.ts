import { quoteFor } from "@/lib/booking/quote";
import type { ExampleService } from "../industries/types";

/**
 * The quote for a marketing example, with the option and add-ons chosen by position. The rules are the booking flow's
 * (`lib/booking/quote`), so the demos show what the real flow would charge.
 */
export function quoteService(
  service: ExampleService,
  optionIndex: number | null = null,
  addonIndexes: number[] = [],
): { durationMinutes: number; priceCents: number; dueNowCents: number } {
  const option = optionIndex === null ? null : (service.options?.[optionIndex] ?? null);
  const addons = addonIndexes.flatMap((i) => {
    const addon = service.addons?.[i];
    return addon ? [addon] : [];
  });
  const q = quoteFor(service, option, addons);
  return { durationMinutes: q.durationMinutes, priceCents: q.totalCents, dueNowCents: q.dueNowCents };
}
