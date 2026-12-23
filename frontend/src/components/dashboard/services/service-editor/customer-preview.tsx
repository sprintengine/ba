"use client";

import { useWatch } from "react-hook-form";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { serviceForm } from "@/lib/copy/services";
import { formatDuration } from "@/lib/format";
import { durationLabel, priceLabel } from "@/lib/booking/quote";
import type { ServiceFormValues as V } from "@/lib/services/service-form";
import { BusinessThemeProvider } from "@/lib/theme/business-theme";
import { useVocabulary } from "@/lib/vocabulary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFmt } from "../../common";

const copy = serviceForm.preview;

/** What customers will see on the booking page, themed with the business colour. */
export function CustomerPreview() {
  const business = useCurrentBusiness();
  const fmt = useFmt();
  const { v } = useVocabulary();
  const values = useWatch<V>() as V;
  const priceText = priceLabel(values, fmt.currency, { locale: fmt.locale, capitalize: true });
  const durText = durationLabel(values);
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden className="text-sm font-medium text-muted-foreground">
        {copy.title(v("customers"))}
      </span>
      <BusinessThemeProvider
        primaryColor={business.branding.primaryColor}
        className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-tight">{values.name || copy.noName}</p>
            <p className="tnum text-sm text-muted-foreground">{durText}</p>
          </div>
          <span className="tnum shrink-0 text-sm font-semibold">{priceText}</span>
        </div>
        {values.description && (
          <p className="line-clamp-4 text-sm text-muted-foreground">{values.description}</p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {values.paymentMode === "deposit" && values.depositCents ? (
            <Badge tone="brand">{copy.deposit(fmt.money(values.depositCents))}</Badge>
          ) : null}
          {values.paymentMode === "at_venue" && <Badge>{copy.inPerson}</Badge>}
          {(values.paymentMode === "full" || values.paymentMode === "deposit") && values.allowPayAtVenue && (
            <Badge>{copy.orInPerson}</Badge>
          )}
          {values.requiresApproval && <Badge tone="info">{copy.needsApproval}</Badge>}
          {values.capacity > 1 && <Badge>{copy.places(values.capacity)}</Badge>}
          {values.locationType === "online" && <Badge>{copy.online}</Badge>}
        </div>
        {values.options.length > 0 && (
          <ul className="flex flex-col divide-y divide-border-subtle rounded-lg border border-border">
            {values.options.map((o, i) => (
              <li key={i} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="truncate">{o.name || copy.option(i + 1)}</span>
                <span className="tnum shrink-0 text-muted-foreground">
                  {formatDuration(o.durationMinutes || 0)} ·{" "}
                  {values.paymentMode === "free" ? copy.free : fmt.price(o.priceCents || 0)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {values.addons.length > 0 && (
          <div className="flex flex-col gap-1 text-sm">
            <span className="text-xs text-subtle-foreground">{copy.extras}</span>
            {values.addons.map((a, i) => (
              <span key={i} className="flex justify-between text-muted-foreground">
                <span>+ {a.name || copy.extra(i + 1)}</span>
                <span className="tnum">
                  {a.priceCents ? fmt.money(a.priceCents, { signed: true }) : copy.free}
                </span>
              </span>
            ))}
          </div>
        )}
        {/* A picture of the booking button, not a control: hidden from assistive technology. */}
        <Button variant="primary" size="sm" tabIndex={-1} aria-hidden className="pointer-events-none mt-1">
          {values.requiresApproval ? copy.request : copy.book}
        </Button>
      </BusinessThemeProvider>
      {!values.isPublic && <p className="text-xs text-muted-foreground">{copy.teamOnly}</p>}
      {!values.isActive && <p className="text-xs text-muted-foreground">{copy.off}</p>}
    </div>
  );
}
