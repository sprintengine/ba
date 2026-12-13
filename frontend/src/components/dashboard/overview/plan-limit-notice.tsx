"use client";

import Link from "next/link";
import { useBilling } from "@/lib/api/hooks";
import { useBusinessContext } from "@/lib/business/business-context";
import { formatMoney } from "@/lib/format";
import { useVocabulary } from "@/lib/vocabulary";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Button } from "@/components/ui/button";

/**
 * The month's limit once a Free business has reached it, so its online bookings have stopped; else null. A paid plan
 * never stops taking bookings (docs/specs/pricing.md P7).
 */
export function usePlanLimitReached(businessId: string, enabled = true) {
  const billing = useBilling(businessId, { enabled }).data;
  if (!billing || billing.plan !== "free") return null;
  return billing.usage.bookingsThisMonth >= billing.usage.limit ? billing.usage.limit : null;
}

/**
 * On the first page anyone sees. On Free, online bookings have stopped, which a business needs to know the day it
 * happens (P6). On a paid plan, bookings carry on past the limit, and the extra ones are added to the next invoice (P8).
 */
export function PlanLimitNotice() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const billing = useBilling(business.id).data;
  const limit = usePlanLimitReached(business.id);
  const paid = billing?.plan === "pro" || billing?.plan === "business";
  const extra = paid ? billing.usage.extraBookings : 0;
  if (limit === null && extra === 0) return null;
  return (
    <div className="flex items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-soft-foreground">
      {limit !== null ? (
        <p>
          <span className="font-medium">
            You&rsquo;ve used all {limit} {v("bookings")} this month.
          </span>{" "}
          New online {v("bookings")} are paused until next month or an upgrade.
        </p>
      ) : (
        <p>
          <span className="font-medium">
            You&rsquo;re {extra.toLocaleString("en-IE")} {v("booking", { count: extra })} over your plan this
            month.
          </span>{" "}
          They add {formatMoney(billing?.usage.extraCents ?? 0, "EUR")} to your next invoice.
        </p>
      )}
      <Button asChild size="sm" variant="secondary" className="dark:bg-surface-raised dark:text-foreground">
        <Link href={dashboardHref(business.slug, "settings/billing")}>See plans</Link>
      </Button>
    </div>
  );
}
