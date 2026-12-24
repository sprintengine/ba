import { industryPreview } from "@/lib/copy/industries";
import { addDaysToPlainDate, formatDate, formatMoney, type PlainDate } from "@/lib/format";
import { demoIsOpen } from "../demo-schedule";
import type { ExampleService, PreviewContent } from "../industries/types";

/** Next [count] bookable days after [today] (demo schedule). */
export function nextOpenDays(today: PlainDate, count: number): PlainDate[] {
  const days: PlainDate[] = [];
  for (let d = addDaysToPlainDate(today, 1); days.length < count; d = addDaysToPlainDate(d, 1)) {
    if (demoIsOpen(d, today)) days.push(d);
  }
  return days;
}

/**
 * The preview's services for the chosen customer group: any group but the first hides restricted services (music:
 * the trial is for new students only).
 */
export function visiblePreviewServices(
  content: PreviewContent,
  group: number,
): { index: number; service: ExampleService }[] {
  const { preview, services } = content;
  return preview.serviceIndexes.flatMap((index) => {
    const service = services[index];
    if (!service || (service.restriction && preview.groups && group !== 0)) return [];
    return [{ index, service }];
  });
}

/** The book button: what is paid now, or what is booked when nothing is. */
export function previewCta(service: ExampleService, dueNowCents: number, booking: string): string {
  switch (service.paymentMode) {
    case "free":
      return industryPreview.button.free(service.name.toLowerCase());
    case "deposit":
      return industryPreview.button.deposit(formatMoney(dueNowCents, "EUR"));
    case "at_venue":
      return industryPreview.button.inPerson(booking.toLowerCase());
    case "full":
      return industryPreview.button.full(formatMoney(dueNowCents, "EUR"));
  }
}

/**
 * The times on offer: the GP's medical card holders (second group) only see the reserved morning windows. The
 * selected time falls back to the second one when the chosen time isn't on offer.
 */
export function previewTimes(
  content: PreviewContent,
  group: number,
  picked: string | null,
): { reserved: boolean; slots: string[]; slot: string | undefined } {
  const reserved = content.slug === "gp-practice" && group === 1;
  const slots = reserved ? content.preview.slots.slice(0, 3) : content.preview.slots;
  return { reserved, slots, slot: picked && slots.includes(picked) ? picked : slots[1] };
}

/** The confirmation after "booking": checkout next for paid services, else confirmed; then what and when. */
export function bookedSummary(
  service: ExampleService,
  day: PlainDate | undefined,
  slot: string | undefined,
  booking: string,
): { title: string; detail: string } {
  const paid = service.paymentMode === "full" || service.paymentMode === "deposit";
  const date = day ? formatDate(day, "UTC", "long") : null;
  return {
    title: paid ? industryPreview.booked.payNext : industryPreview.booked.confirmed(booking),
    detail: industryPreview.booked.detail(service.name, date, slot ?? ""),
  };
}
