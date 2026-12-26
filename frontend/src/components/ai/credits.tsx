"use client";

import Link from "next/link";
import { aiCredits as copy } from "@/lib/copy/settings";
import { AiIcon } from "@/components/brand/logo";
import type { AiCredits } from "@/lib/api/types";
import { creditsTone, formatCredits } from "@/lib/ai/credits";
import { useCurrentBusiness, usePermissions } from "@/lib/business/business-context";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Notice } from "@/components/ui/notice";
import { Meter } from "@/components/ui/meter";

const METER_TONE = { ok: "brand", low: "warning", out: "danger" } as const;

/** The credits bar: "42 of 200 used" with a meter (tone follows how much is left). */
export function CreditsMeter({
  credits,
  label = copy.meter,
  className,
}: {
  credits: AiCredits;
  label?: string;
  className?: string;
}) {
  const business = useCurrentBusiness();
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="tnum font-medium">
          {formatCredits(credits.used, business.locale)} / {formatCredits(credits.limit, business.locale)}
        </span>
      </div>
      <Meter
        label={label}
        value={credits.used}
        max={credits.limit}
        valueText={copy.left(formatCredits(credits.remaining, business.locale))}
        tone={METER_TONE[creditsTone(credits)]}
      />
      <p className="text-xs text-muted-foreground">
        {copy.resets(
          formatCredits(credits.remaining, business.locale),
          formatDate(credits.resetsOn, business.timezone, "dayMonth", business.locale),
        )}
        {credits.overage && ` ${copy.overage}`}
      </p>
    </div>
  );
}

/**
 * The inline "running low" / "used up" notice for AI surfaces (Bo, the site builder). Renders nothing while there
 * are plenty of credits. Owners get a link to their usage and plans.
 */
export function CreditsNotice({ credits, className }: { credits: AiCredits; className?: string }) {
  const business = useCurrentBusiness();
  const { manageBilling } = usePermissions();
  const tone = creditsTone(credits);
  if (tone === "ok") return null;
  const resets = formatDate(credits.resetsOn, business.timezone, "dayMonth", business.locale);
  return (
    <Notice
      role="status"
      tone={tone === "out" ? "danger" : "warning"}
      icon={<AiIcon />}
      className={className}
    >
      <p>
        {tone === "out" ? (
          <>
            <strong className="font-medium">{copy.usedUp}</strong> {copy.usedUpNext(resets)}
          </>
        ) : (
          <>
            <strong className="font-medium">{copy.low}</strong>{" "}
            {copy.lowNext(formatCredits(credits.remaining, business.locale), resets)}
          </>
        )}{" "}
        {manageBilling && (
          <Link
            href={dashboardHref(business.slug, "settings/billing")}
            className="font-medium underline underline-offset-2"
          >
            {tone === "out" ? copy.seePlans : copy.seeUsage}
          </Link>
        )}
      </p>
    </Notice>
  );
}
