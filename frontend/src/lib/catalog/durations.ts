import { noticeTimes } from "@/lib/copy/services";
import { formatDuration } from "@/lib/format";

/** How much notice a business asks for, in words: "No notice needed", "30 minutes", "2 hours", "1 day", "1 week". */
export function noticeLabel(minutes: number): string {
  if (minutes === 0) return noticeTimes.none;
  if (minutes === 10_080) return noticeTimes.week;
  if (minutes % 1440 === 0) return noticeTimes.days(minutes / 1440);
  if (minutes % 60 === 0) return noticeTimes.hours(minutes / 60);
  return minutes < 60 ? noticeTimes.minutes(minutes) : formatDuration(minutes);
}
