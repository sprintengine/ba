"use client";

import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { cityTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { timeStep } from "@/lib/copy/booking";

/**
 * "Times are in Dublin time.", noting when that differs from the visitor's device. `onlyWhenDifferent` says nothing to
 * a visitor in the same timezone.
 */
export function TimezoneNote({
  timeZone,
  onlyWhenDifferent = false,
  className,
}: {
  timeZone: string;
  onlyWhenDifferent?: boolean;
  className?: string;
}) {
  const [differs, setDiffers] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only check after hydration
    setDiffers(Intl.DateTimeFormat().resolvedOptions().timeZone !== timeZone);
  }, [timeZone]);
  if (onlyWhenDifferent && !differs) return null;
  return (
    <p className={cn("flex items-start gap-1.5 text-sm text-muted-foreground", className)}>
      <Globe className="mt-0.5 size-3.5 shrink-0 text-subtle-foreground" aria-hidden />
      <span>
        {timeStep.timeZone(cityTime(timeZone))}
        {differs && <span> {timeStep.timeZoneDiffers}</span>}
      </span>
    </p>
  );
}
