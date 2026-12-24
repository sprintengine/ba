/** Release schedule wording (§21): plain-English summaries and "opens …" labels. Pure. */
import type { ReleaseDay, ReleaseSchedule, ReleaseState } from "@/lib/api/types";
import { openingWords as copy } from "@/lib/copy/settings";
import {
  addDaysToPlainDate,
  diffPlainDates,
  formatDate,
  formatTime,
  todayInTz,
  toPlainDate,
} from "@/lib/format/datetime";
import { DEFAULT_LOCALE } from "@/lib/format/locale";
import type { ReleaseTiming } from "./calendar";

/** A wall-clock "HH:mm" in the locale's style ("17:00", "5:00 PM"). */
export function formatClock(time: string, locale = DEFAULT_LOCALE): string {
  return formatTime(`1970-01-01T${time}:00Z`, "UTC", locale);
}

/** "Monday" … "Sunday" for an ISO weekday, in the locale. */
export function weekdayName(weekday: number, locale = DEFAULT_LOCALE): string {
  // 5 October 2026 is a Monday.
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${addDaysToPlainDate("2026-10-05", weekday - 1)}T12:00:00Z`),
  );
}

/** Which week a weekly release opens: "next week (Monday to Sunday)", "the week after next", "the week 3 weeks from now". */
export function weekAheadLabel(weeksAhead: number): string {
  if (weeksAhead <= 1) return copy.nextWeek;
  if (weeksAhead === 2) return copy.weekAfterNext;
  return copy.weeksAway(weeksAhead);
}

/** How far ahead of a day it opens: "the same day", "the day before", "3 days before". */
export function daysBeforeLabel(daysBefore: number): string {
  if (daysBefore === 0) return copy.sameDay;
  if (daysBefore === 1) return copy.dayBefore;
  return copy.daysBefore(daysBefore);
}

/** "Each day opens for booking at 17:00 the day before." / "Every Friday at 22:00, we open the week after next for booking." */
export function scheduleSummary(t: ReleaseTiming, locale = DEFAULT_LOCALE): string {
  const clock = formatClock(t.time, locale);
  if (t.cadence === "weekly") {
    return copy.weekly(weekdayName(t.weekday ?? 1, locale), clock, weekAheadLabel(t.weeksAhead ?? 1));
  }
  const daysBefore = t.daysBefore ?? 0;
  const base = copy.daily(clock, daysBeforeLabel(daysBefore));
  if (!t.weekdaysOnly) return base;
  return `${base} ${daysBefore === 1 ? copy.weekendsDayBefore : copy.weekends}`;
}

/**
 * When a release opens, from the business's point of view: "today at 17:00", "tomorrow at 09:00",
 * "Wed 14 Oct at 17:00"; past openings read the same way.
 */
export function opensLabel(
  iso: string,
  timeZone: string,
  locale = DEFAULT_LOCALE,
  now: Date = new Date(),
): string {
  const clock = formatTime(iso, timeZone, locale);
  const diff = diffPlainDates(toPlainDate(iso, timeZone), todayInTz(timeZone, now));
  if (diff === 0) return copy.today(clock);
  if (diff === 1) return copy.tomorrow(clock);
  if (diff === -1) return copy.yesterday(clock);
  return copy.onDate(formatDate(iso, timeZone, "dayMonth", locale), clock);
}

/** The services a schedule covers, by name ("GP consultation, Nurse appointment"); unknown ids are skipped. */
export function servicesLabel(serviceIds: string[], services: { id: string; name: string }[]): string {
  const names = services.filter((s) => serviceIds.includes(s.id)).map((s) => s.name);
  return names.length > 0 ? names.join(", ") : copy.noServices;
}

/** Who a schedule covers: "Everyone" or the groups by name. */
export function whoLabel(
  schedule: Pick<ReleaseSchedule, "everyone" | "groupIds">,
  groups: { id: string; name: string }[],
): string {
  if (schedule.everyone) return copy.everyone;
  const names = groups.filter((g) => schedule.groupIds.includes(g.id)).map((g) => g.name);
  return names.length > 0 ? names.join(", ") : copy.noGroups;
}

export const RELEASE_STATE: Record<
  ReleaseState,
  { label: string; tone: "success" | "neutral" | "warning" | "danger" }
> = {
  open: { label: copy.state.open, tone: "success" },
  scheduled: { label: copy.state.scheduled, tone: "neutral" },
  moved: { label: copy.state.moved, tone: "warning" },
  held: { label: copy.state.held, tone: "danger" },
};

/**
 * The day as of `now`: a release whose time has passed is open, even if the data was fetched before it (the dashboard
 * refreshes releases every few minutes, not at each release).
 */
export function liveDay(day: ReleaseDay, now: Date): ReleaseDay {
  const passed = day.opensAt !== null && Date.parse(day.opensAt) <= now.getTime();
  return passed && (day.state === "scheduled" || day.state === "moved") ? { ...day, state: "open" } : day;
}
