"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useAiUsage } from "@/lib/api/hooks";
import type { AiUsage } from "@/lib/api/types";
import { aiCreditUses, formatCredits } from "@/lib/ai/credits";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { aiCredits as copy } from "@/lib/copy/settings";
import { CreditsMeter, CreditsNotice } from "@/components/ai/credits";
import { ErrorState } from "@/components/common/feedback";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Meter } from "@/components/ui/meter";
import { useFmt } from "../common";
import { SettingGroup, SettingRow } from "./settings-common";

/** Recharts only loads when the chart is shown (it was a third of the billing page's JavaScript). */
const DailyChart = dynamic(() => import("./ai-usage-chart").then((m) => m.DailyChart), {
  ssr: false,
  loading: () => <Skeleton className="h-48 rounded-lg" />,
});

/**
 * Settings → Billing: this month's AI credits, what used them and a daily series (with a table view). Not shown where
 * nothing on this deployment draws on them (`aiCreditUses`).
 */
export function AiUsageCard() {
  const business = useCurrentBusiness();
  const uses = aiCreditUses(business);
  return uses ? <AiUsageDetails uses={uses} /> : null;
}

function AiUsageDetails({ uses }: { uses: string }) {
  const business = useCurrentBusiness();
  const usage = useAiUsage(business.id);
  const [asTable, setAsTable] = useState(false);
  const u = usage.data;
  // Before the first use the breakdown says so: a chart would only show an empty scale.
  const used = u?.byFeature.some((f) => f.requests > 0);
  return (
    <SettingGroup title={copy.title} description={copy.body(uses)}>
      {usage.isError ? (
        <SettingRow stacked>
          <ErrorState error={usage.error} onRetry={() => usage.refetch()} />
        </SettingRow>
      ) : !u ? (
        <SettingRow stacked>
          <Skeleton className="h-40 rounded-lg" />
        </SettingRow>
      ) : (
        <>
          <SettingRow stacked>
            <CreditsMeter credits={u.credits} />
            <CreditsNotice credits={u.credits} />
            {!u.model.configured && <p className="text-sm text-muted-foreground">{copy.noModel}</p>}
          </SettingRow>
          <SettingRow stacked>
            <FeatureBreakdown usage={u} />
          </SettingRow>
          {used && (
            <SettingRow stacked>
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-medium">{copy.daily.title}</h4>
                <SegmentedControl
                  size="sm"
                  aria-label={copy.daily.view}
                  value={asTable ? "table" : "chart"}
                  onValueChange={(x) => setAsTable(x === "table")}
                  options={[
                    { value: "chart", label: copy.daily.chart },
                    { value: "table", label: copy.daily.table },
                  ]}
                />
              </div>
              {asTable ? <DailyTable usage={u} /> : <DailyChart usage={u} />}
            </SettingRow>
          )}
        </>
      )}
    </SettingGroup>
  );
}

function FeatureBreakdown({ usage }: { usage: AiUsage }) {
  const business = useCurrentBusiness();
  const rows = usage.byFeature.filter((f) => f.requests > 0).sort((a, b) => b.credits - a.credits);
  const max = Math.max(0.01, ...rows.map((r) => r.credits));
  if (rows.length === 0) return <p className="text-sm text-subtle-foreground">{copy.uses.none}</p>;
  return (
    <ul className="flex flex-col gap-3.5" aria-label={copy.uses.label}>
      {rows.map((r) => (
        <li key={r.feature} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{r.label}</span>
            <span className="tnum shrink-0 text-muted-foreground">
              <span className="font-medium text-foreground">{formatCredits(r.credits, business.locale)}</span>{" "}
              {copy.uses.credits} · {copy.uses.requests(r.requests)}
            </span>
          </div>
          <Meter label={null} value={r.credits} max={max} tone="chart" />
        </li>
      ))}
    </ul>
  );
}

function DailyTable({ usage }: { usage: AiUsage }) {
  const fmt = useFmt();
  const business = useCurrentBusiness();
  return (
    <div className="max-h-64 overflow-auto rounded-lg border border-border">
      <Table>
        <TableHeader className="sticky top-0 bg-surface-sunken">
          <TableRow>
            <TableHead>{copy.daily.date}</TableHead>
            <TableHead align="right">{copy.daily.credits}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...usage.daily].reverse().map((d) => (
            <TableRow key={d.date}>
              <TableCell className="h-9">{fmt.day(d.date)}</TableCell>
              <TableCell align="right" className="h-9">
                {formatCredits(d.credits, business.locale)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
