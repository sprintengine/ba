import { cn } from "@/lib/utils";

const TONES = {
  brand: "bg-brand",
  chart: "bg-chart-1",
  warning: "bg-warning",
  danger: "bg-danger",
} as const;

type MeterProps = {
  value: number;
  max?: number;
  tone?: keyof typeof TONES;
  /** `progress` for something being worked through; otherwise the bar measures an amount. */
  kind?: "meter" | "progress";
  className?: string;
} & (
  | { label: string; valueText?: string }
  /** The text beside it already says the amount, so screen readers skip the bar. */
  | { label: null; valueText?: never }
);

/** A bar filled as far as `value` goes into `max`: what's used of an allowance, or a share of a whole. */
export function Meter({
  value,
  max = 100,
  tone = "brand",
  kind = "meter",
  label,
  valueText,
  className,
}: MeterProps) {
  // An allowance of nothing is one that is used up.
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 100;
  const semantics =
    label === null
      ? { "aria-hidden": true }
      : {
          role: kind === "progress" ? "progressbar" : "meter",
          "aria-label": label,
          "aria-valuemin": 0,
          "aria-valuemax": max,
          "aria-valuenow": Math.min(max, Math.max(0, value)),
          "aria-valuetext": valueText,
        };
  return (
    <div {...semantics} className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", TONES[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
