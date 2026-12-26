import { changeCard } from "@/lib/copy/account";
import { timeWords } from "@/lib/copy/shared";
import { formatRelativeDay, formatTime } from "@/lib/format";

/** When a proposed change runs out, with the day unless it's today: "until 22:48", "until tomorrow, 22:48". */
export function untilWhen(expiresAt: string, timezone: string, locale?: string, now?: Date): string {
  const day = formatRelativeDay(expiresAt, timezone, locale, now);
  const time = formatTime(expiresAt, timezone, locale);
  if (day === timeWords.today) return changeCard.until(time, null);
  return changeCard.until(time, day === timeWords.tomorrow ? day.toLowerCase() : day);
}
