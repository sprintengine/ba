"use client";

import type { ReportSummary } from "@/lib/api/types";
import { reports } from "@/lib/copy/dashboard";
import { rankResources, rankServices } from "@/lib/dashboard/reports";
import { useVocabulary } from "@/lib/vocabulary";
import { useFmt } from "../common";
import { Meter } from "@/components/ui/meter";

/** Bookings and revenue per service, with a bar relative to the busiest. */
export function ServiceBars({ data }: { data: ReportSummary }) {
  const fmt = useFmt();
  const { v } = useVocabulary();
  const rows = rankServices(data.byService);
  const max = Math.max(1, ...rows.map((r) => r.bookings));
  if (rows.length === 0)
    return <p className="text-sm text-subtle-foreground">{reports.byService.empty(v("bookings"))}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {rows.map((r) => (
        <li key={r.serviceId} className="flex flex-col gap-1 py-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{r.name}</span>
            <span className="tnum shrink-0 text-muted-foreground">
              {r.bookings} · {fmt.money(r.revenueCents)}
            </span>
          </div>
          <Meter label={null} value={r.bookings} max={max} tone="chart" />
        </li>
      ))}
    </ul>
  );
}

/** Booked time as a share of open hours, per resource. */
export function UtilisationBars({ data }: { data: ReportSummary }) {
  const fmt = useFmt();
  const rows = rankResources(data.byResource);
  if (rows.length === 0) return <p className="text-sm text-subtle-foreground">{reports.howBusy.empty}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {rows.map((r) => {
        const pct = Math.round(r.utilisation * 100);
        return (
          <li key={r.resourceId} className="flex flex-col gap-1 py-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium">{r.name}</span>
              <span className="tnum shrink-0 text-muted-foreground">
                <span className="font-medium text-foreground">{pct}%</span> ·{" "}
                {reports.howBusy.share(
                  fmt.duration(Math.round(r.bookedMinutes)),
                  fmt.duration(Math.round(r.availableMinutes)),
                )}
              </span>
            </div>
            <Meter label={reports.howBusy.meterLabel(r.name)} value={pct} tone="chart" />
          </li>
        );
      })}
    </ul>
  );
}
