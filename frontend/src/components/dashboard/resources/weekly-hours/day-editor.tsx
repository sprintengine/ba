"use client";

import { useId } from "react";
import { Plus, X } from "lucide-react";
import type { CustomerGroup, DayOfWeek } from "@/lib/api/types";
import { nextRange, validateDay, type TimeRange } from "@/lib/availability/weekly-hours";
import { weeklyHours } from "@/lib/copy/services";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Switch } from "@/components/ui/switch";
import { TimeInput } from "@/components/ui/time-input";
import { AudiencePicker } from "./audience-picker";

const copy = weeklyHours.day;

const COPY_TARGETS: { words: { button: string; days: string }; days: DayOfWeek[] }[] = [
  { words: copy.copyAll, days: [1, 2, 3, 4, 5, 6, 7] },
  { words: copy.copyWeekdays, days: [1, 2, 3, 4, 5] },
  { words: copy.copyWeekend, days: [6, 7] },
];

/** One weekday's hours in full, opened from the timeline: open or closed, each range, who can book it, and copying. */
export function DayEditor({
  label,
  ranges,
  groups,
  onChange,
  onCopy,
}: {
  label: string;
  ranges: TimeRange[];
  groups: CustomerGroup[];
  onChange: (ranges: TimeRange[]) => void;
  onCopy: (targets: DayOfWeek[]) => void;
}) {
  const errors = validateDay(ranges);
  const errorId = useId();
  const open = ranges.length > 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <label className="flex items-center gap-2 text-sm text-muted-foreground pointer-coarse:min-h-11">
          {open ? copy.open : copy.closed}
          <Switch
            size="sm"
            aria-label={copy.switch(label)}
            checked={open}
            onCheckedChange={(c) => onChange(c ? [nextRange([])] : [])}
          />
        </label>
      </div>
      {ranges.map((r, i) => {
        // Several ranges on a day: number them so each control has its own name.
        const which = ranges.length > 1 ? ` (${i + 1})` : "";
        const error = errors[i];
        const invalid = {
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? `${errorId}-${i}` : undefined,
        };
        const setRange = (patch: Partial<TimeRange>) =>
          onChange(ranges.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        return (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <TimeInput
                size="sm"
                value={r.startTime}
                aria-label={copy.start(label, which)}
                {...invalid}
                className="w-full min-w-0 flex-1"
                onValueChange={(t) => t && setRange({ startTime: t })}
              />
              <span aria-hidden className="text-subtle-foreground">
                {copy.to}
              </span>
              <TimeInput
                size="sm"
                value={r.endTime}
                aria-label={copy.end(label, which)}
                {...invalid}
                className="w-full min-w-0 flex-1"
                onValueChange={(t) => t && setRange({ endTime: t })}
              />
              <IconButton
                size="sm"
                label={copy.remove(label, `${r.startTime}–${r.endTime}`)}
                onClick={() => onChange(ranges.filter((_, j) => j !== i))}
              >
                <X />
              </IconButton>
            </div>
            {groups.length > 0 && (
              <AudiencePicker
                label={`${label} ${r.startTime}–${r.endTime}`}
                groups={groups}
                value={r.audienceGroupIds}
                onChange={(ids) => setRange({ audienceGroupIds: ids })}
              />
            )}
            {error && (
              <p
                id={`${errorId}-${i}`}
                role="alert"
                className="text-xs font-medium text-danger-soft-foreground"
              >
                {error}
              </p>
            )}
          </div>
        );
      })}
      {open && (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          aria-label={copy.addTo(label)}
          onClick={() => onChange([...ranges, nextRange(ranges)])}
        >
          <Plus /> {copy.add}
        </Button>
      )}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-border-subtle pt-2">
        <span className="pr-1 text-xs text-muted-foreground">{copy.copyTo}</span>
        {COPY_TARGETS.map((target) => (
          <Button
            key={target.words.days}
            size="xs"
            variant="ghost"
            aria-label={copy.copyLabel(label, target.words.days)}
            onClick={() => onCopy(target.days)}
          >
            {target.words.button}
          </Button>
        ))}
      </div>
    </div>
  );
}
