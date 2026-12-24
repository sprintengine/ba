"use client";

import { useState } from "react";
import { CircleAlert } from "lucide-react";
import type { BillingInfo, BillingPrice, Plan } from "@/lib/api/types";
import { errorMessage, isApiError } from "@/lib/api/client";
import { useBilling, useBillingCheckout, useBillingPortal } from "@/lib/api/hooks";
import { useBusinessContext, usePermissions } from "@/lib/business/business-context";
import { billingSettings as copy } from "@/lib/copy/settings";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useVocabulary } from "@/lib/vocabulary";
import { ErrorState } from "@/components/common/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { AiUsageCard } from "./ai-usage-card";
import { TextRemindersCard } from "./text-reminders-card";
import { currentPageUrl, SettingGroup, SettingRow, SettingsHeader, settingsStack } from "./settings-common";

const FALLBACK_PRICES: BillingPrice[] = [
  {
    plan: "free",
    name: copy.fallback.free.name,
    amountCents: 0,
    currency: "EUR",
    interval: "month",
    features: copy.fallback.free.features,
  },
  {
    plan: "pro",
    name: copy.fallback.pro.name,
    amountCents: 1900,
    currency: "EUR",
    interval: "month",
    features: copy.fallback.pro.features,
  },
  {
    plan: "business",
    name: copy.fallback.business.name,
    amountCents: 9900,
    currency: "EUR",
    interval: "month",
    features: copy.fallback.business.features,
  },
];

/** Subscription statuses the backend treats as a live subscription. */
const LIVE_STATUSES = ["active", "trialing", "past_due"];

export function BillingSettings() {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const { v } = useVocabulary();
  const billing = useBilling(business.id, { enabled: perms.manageBilling });
  const checkout = useBillingCheckout(business.id);
  const portal = useBillingPortal(business.id);
  const [notConfigured, setNotConfigured] = useState<string | null>(null);
  const b = billing.data;
  const prices = b?.prices.length ? b.prices : FALLBACK_PRICES;
  const order: Plan[] = ["free", "pro", "business"];
  const sorted = [...prices].sort((x, y) => order.indexOf(x.plan) - order.indexOf(y.plan));
  const others = sorted.filter((p) => p.plan !== billing.data?.plan);
  const nameOf = (plan: Plan) => sorted.find((p) => p.plan === plan)?.name ?? plan;
  // A live subscription changes plan in Stripe's portal: the backend refuses a second checkout (BillingRoutes).
  const subscribed = !!b && b.plan !== "free" && LIVE_STATUSES.includes(b.status);
  const openPortal = () => go(() => portal.mutateAsync({ returnUrl: currentPageUrl() }));

  const go = async (fn: () => Promise<{ url: string }>) => {
    try {
      const { url } = await fn();
      window.location.assign(url);
    } catch (err) {
      if (isApiError(err) && err.code === "PAYMENTS_NOT_CONFIGURED") setNotConfigured(err.message);
      else toast.error(errorMessage(err));
    }
  };

  if (!perms.manageBilling) {
    return (
      <>
        <SettingsHeader segment="billing" />
        <SettingGroup title={copy.title}>
          <SettingRow label={copy.ownerOnly.label} help={copy.ownerOnly.help} />
        </SettingGroup>
      </>
    );
  }

  return (
    <>
      <SettingsHeader segment="billing" />
      {billing.isError ? (
        <ErrorState error={billing.error} onRetry={() => billing.refetch()} />
      ) : billing.isPending ? (
        <div className={settingsStack}>
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className={settingsStack}>
          <SettingGroup title={copy.title}>
            <SettingRow
              action
              label={
                <span className="flex flex-wrap items-center gap-2">
                  <span>{copy.current(nameOf(b!.plan))}</span>
                  {b!.status && b!.status !== "active" && (
                    <Badge tone="warning" className="first-letter:uppercase">
                      {copy.status[b!.status] ?? b!.status.replace(/_/g, " ")}
                    </Badge>
                  )}
                </span>
              }
              help={b!.plan === "free" ? copy.freeHelp : copy.paidHelp}
            >
              {b!.plan !== "free" ? (
                <Button variant="secondary" loading={portal.isPending} onClick={() => void openPortal()}>
                  {copy.manage}
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <a href="#plans">{copy.seePlans}</a>
                </Button>
              )}
            </SettingRow>
            <SettingRow stacked>
              <UsageMeter
                used={b!.usage.bookingsThisMonth}
                limit={b!.usage.limit}
                label={copy.usage.label(v("bookings", { title: true }))}
                note={usageNote(b!, nameOf, v)}
              />
            </SettingRow>
          </SettingGroup>

          <AiUsageCard />

          <TextRemindersCard businessId={business.id} />

          {notConfigured && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-warning-border bg-warning-soft px-4.5 py-3 text-sm text-warning-soft-foreground"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong className="font-medium">{copy.notReady}</strong> {notConfigured}
              </span>
            </div>
          )}

          {/* The plan you're on is the group above; these are the ones to move to. */}
          <SettingGroup
            id="plans"
            title={copy.plans.title}
            className="scroll-mt-20"
            note={copy.plans.note + (b!.betaOffer && !subscribed ? ` ${copy.plans.beta}` : "")}
          >
            {others.map((p) => (
              <SettingRow
                key={p.plan}
                action
                label={
                  <span className="flex items-baseline gap-2">
                    <span>{p.name ?? p.plan}</span>
                    <span className="tnum font-normal text-muted-foreground">
                      {copy.plans.price(formatMoney(p.amountCents, p.currency), p.interval)}
                    </span>
                  </span>
                }
                help={(p.features ?? []).join(" · ")}
              >
                {p.plan !== "free" && (
                  <Button
                    variant="secondary"
                    loading={
                      subscribed ? portal.isPending : checkout.isPending && checkout.variables.plan === p.plan
                    }
                    onClick={() =>
                      subscribed
                        ? void openPortal()
                        : void go(() =>
                            checkout.mutateAsync({
                              plan: p.plan as "pro" | "business",
                              returnUrl: currentPageUrl(),
                            }),
                          )
                    }
                  >
                    {b!.plan === "free"
                      ? copy.plans.upgrade(p.name ?? p.plan)
                      : copy.plans.switch(p.name ?? p.plan)}
                  </Button>
                )}
              </SettingRow>
            ))}
          </SettingGroup>
        </div>
      )}
    </>
  );
}

type Vocab = ReturnType<typeof useVocabulary>["v"];

/**
 * What the meter says under it (docs/specs/pricing.md P6, P8, P11). Free refuses bookings past its limit, so it warns
 * as the limit gets close. A paid plan takes them and bills them, so past its limit it says how many are extra, what
 * they cost, and when the next plan up would cost no more.
 */
function usageNote(b: BillingInfo, nameOf: (plan: Plan) => string, v: Vocab): string | null {
  const { bookingsThisMonth: used, limit, extraBookings, extraCents, betterPlan } = b.usage;
  const pct = (used / Math.max(1, limit)) * 100;
  if (b.plan === "free") {
    if (pct >= 100) return copy.usage.freeFull;
    return pct >= 70 ? copy.usage.freeClose : null;
  }
  if (extraBookings > 0) {
    const extra = `${extraBookings.toLocaleString("en-IE")} ${v("booking", { count: extraBookings })}`;
    const cost = formatMoney(extraCents, "EUR");
    const better = betterPlan ? ` ${copy.usage.better(nameOf(betterPlan))}` : "";
    return `${copy.usage.extra(extra, cost)}${better}`;
  }
  return pct >= 70 ? copy.usage.paidClose : null;
}

function UsageMeter({
  used,
  limit,
  label,
  note,
}: {
  used: number;
  limit: number;
  label: string;
  note: string | null;
}) {
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="tnum font-medium">
          {used.toLocaleString("en-IE")} / {limit.toLocaleString("en-IE")}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-label={label}
      >
        <div
          className={cn("h-full rounded-full transition-[width]", pct >= 70 ? "bg-warning" : "bg-brand")}
          style={{ width: `${pct}%` }}
        />
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
