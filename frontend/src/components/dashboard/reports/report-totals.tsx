"use client";

import type { ReportSummary } from "@/lib/api/types";
import { useState } from "react";
import { reports } from "@/lib/copy/dashboard";
import { percentOf } from "@/lib/dashboard/reports";
import { useVocabulary } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat";
import { useFmt } from "../common";
import type { Measure } from "./day-chart";

const words = reports.totals;

/** A number that drives the chart below it: choosing it is how the chart changes. */
function ChartNumber({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "focus-ring rounded-xl p-3 text-left transition-colors [&_*]:cursor-pointer",
        selected ? "bg-accent" : "hover:bg-accent/60",
      )}
    >
      {children}
    </button>
  );
}

/** The numbers that give the period its context, without driving the chart. */
function QuietFigures({
  totals: t,
  loading,
}: {
  totals: ReportSummary["totals"] | undefined;
  loading: boolean;
}) {
  const { v } = useVocabulary();
  const fmt = useFmt();
  const share = (n: number) => {
    const pct = t ? percentOf(n, t.bookings) : null;
    return pct === null ? undefined : words.share(pct, v("bookings"));
  };
  return (
    <>
      <StatCard
        className="p-3"
        label={words.cancelled}
        value={t?.cancelled ?? 0}
        loading={loading}
        hint={share(t?.cancelled ?? 0)}
      />
      <StatCard
        className="p-3"
        label={words.noShows}
        value={t?.noShows ?? 0}
        loading={loading}
        hint={share(t?.noShows ?? 0)}
      />
      <StatCard
        className="p-3"
        label={words.newCustomers(v("customers"))}
        value={t?.newCustomers ?? 0}
        loading={loading}
        hint={words.newCustomersHint}
      />
      <StatCard
        className="p-3"
        label={words.refunded}
        value={fmt.money(t?.refundedCents ?? 0)}
        loading={loading}
        hint={words.refundedHint(v("customers"))}
      />
    </>
  );
}

/** The period's headline numbers. Bookings and revenue pick what the chart shows; the rest are the quiet context. */
export function ReportTotals({
  totals: t,
  days,
  loading,
  measure,
  onMeasure,
}: {
  totals: ReportSummary["totals"] | undefined;
  /** Days in the period (for the revenue per day). */
  days: number;
  loading: boolean;
  measure: Measure;
  onMeasure: (measure: Measure) => void;
}) {
  const { v } = useVocabulary();
  const fmt = useFmt();
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className={cn(
        "grid grid-cols-2 items-start gap-2 sm:grid-cols-3 lg:grid-cols-6",
        // A phone keeps the two that drive the chart, so the chart is on the first screen.
        !expanded && "max-sm:[&>*:nth-child(n+3)]:hidden max-sm:[&>button:last-child]:block",
      )}
    >
      <ChartNumber selected={measure === "bookings"} onSelect={() => onMeasure("bookings")}>
        <StatCard
          label={v("bookings", { title: true })}
          value={t?.bookings ?? 0}
          loading={loading}
          hint={t ? words.confirmed(t.confirmed) : undefined}
        />
      </ChartNumber>
      <ChartNumber selected={measure === "revenue"} onSelect={() => onMeasure("revenue")}>
        <StatCard
          label={words.revenue}
          value={fmt.money(t?.revenueCents ?? 0)}
          loading={loading}
          hint={t && days > 0 ? words.perDay(fmt.money(Math.round(t.revenueCents / days))) : undefined}
        />
      </ChartNumber>
      <QuietFigures totals={t} loading={loading} />
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((e) => !e)}
        className="focus-ring col-span-2 min-h-11 rounded-lg text-left text-sm font-medium text-muted-foreground sm:hidden"
      >
        {expanded ? words.fewer : words.more}
      </button>
    </div>
  );
}
