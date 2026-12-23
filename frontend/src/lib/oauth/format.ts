import { browserTimeZone, diffPlainDates, formatDate, toPlainDate, todayInTz } from "@/lib/format";
import { appDates } from "@/lib/copy/account";

/** The viewer's own time zone (connected apps belong to the person, not a business). */
export function viewerTimeZone(): string {
  return browserTimeZone() ?? "UTC";
}

/** "Connected 1 Oct 2026". */
export function formatConnectedAt(iso: string, timeZone: string): string {
  return appDates.connected(formatDate(iso, timeZone, "medium"));
}

/** appDates.today / "yesterday" / "3 days ago" (within a week) / "on 1 Oct 2026", or appDates.never. */
export function formatLastUsed(iso: string | null, timeZone: string, now: Date = new Date()): string {
  if (!iso) return appDates.never;
  const days = diffPlainDates(todayInTz(timeZone, now), toPlainDate(iso, timeZone));
  if (days <= 0) return appDates.today;
  if (days === 1) return appDates.yesterday;
  if (days < 7) return appDates.daysAgo(days);
  return appDates.on(formatDate(iso, timeZone, "medium"));
}
