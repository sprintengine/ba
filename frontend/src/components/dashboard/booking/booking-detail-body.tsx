"use client";

import { useState } from "react";
import { AppLink } from "@/components/ui/app-link";
import { CalendarClock, Eye, EyeOff, Mail, Phone, Timer, X } from "lucide-react";
import type { BookingDetail, BookingSource } from "@/lib/api/types";
import { useCustomerGroups } from "@/lib/api/hooks";
import { bookingMinutes } from "@/lib/booking/booking";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { bookingDetail as words } from "@/lib/copy/dashboard";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useVocabulary } from "@/lib/vocabulary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ColorDot, PanelSection, ResourceKindIcon, SensitiveMark, useFmt } from "../common";
import { BookingHistory } from "./booking-history";
import { PaymentSection } from "./booking-payment";
import { Callout } from "./callout";
import { InternalNotes } from "./internal-notes";
import { PaymentLink } from "./payment-link";

/** Everything about a booking, top to bottom: status notes, the summary, payment, answers, notes, history. */
export function BookingDetailBody({ booking: b }: { booking: BookingDetail }) {
  return (
    <div className="flex flex-col gap-6">
      <StatusCallouts booking={b} />
      <Summary booking={b} />
      <PaymentSection booking={b} />
      {b.answers.length > 0 && (
        <PanelSection title={words.answers.title}>
          <dl className="flex flex-col gap-3">
            {b.answers.map((a) => (
              <Answer key={a.questionId} label={a.label} value={a.value} sensitive={a.sensitive} />
            ))}
          </dl>
        </PanelSection>
      )}
      <CustomerNote notes={b.customerNotes} />
      <InternalNotes booking={b} />
      <BookingHistory booking={b} />
    </div>
  );
}

/** Held for payment (with its link), needs approval, or cancelled (by whom, when, why). */
function StatusCallouts({ booking: b }: { booking: BookingDetail }) {
  const fmt = useFmt();
  const { v } = useVocabulary();
  return (
    <>
      {b.status === "held" && b.holdExpiresAt && (
        <Callout tone="warning" icon={<Timer />}>
          {words.waitingForPayment(fmt.time(b.holdExpiresAt))}
        </Callout>
      )}
      {b.status === "held" && b.checkoutUrl && <PaymentLink booking={b} checkoutUrl={b.checkoutUrl} />}
      {b.status === "pending_approval" && (
        <Callout tone="warning" icon={<CalendarClock />}>
          {words.waitingForApproval(v("customer"))}
        </Callout>
      )}
      {b.status === "cancelled" && (
        <Callout tone="danger" icon={<X />}>
          {b.cancelledAt
            ? words.cancelled.on(cancelledBy(b.cancelledBy, v("customer")), fmt.dateTime(b.cancelledAt))
            : cancelledBy(b.cancelledBy, v("customer"))}
          .
          {b.cancellationReason ? (
            <span className="mt-1 block text-foreground/80">“{b.cancellationReason}”</span>
          ) : null}
        </Callout>
      )}
    </>
  );
}

function cancelledBy(who: BookingDetail["cancelledBy"], customer: string) {
  if (who === "customer") return words.cancelled.byCustomer(customer);
  if (who === "business") return words.cancelled.byBusiness;
  return who === "system" ? words.cancelled.automatically : words.cancelled.unknown;
}

/** One line of the summary: a label and what it says. */
function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-1 flex-col gap-1">{children}</dd>
    </div>
  );
}

const BOOKED_FROM: Record<BookingSource, (when: string) => string> = {
  public: words.summary.bookedOnPage,
  dashboard: words.summary.bookedByTeam,
  api: words.summary.bookedByApp,
  ai: words.summary.bookedByAi,
};

/** Who, what, with whom and how to reach them, on flat rows; then where it was booked. */
function Summary({ booking: b }: { booking: BookingDetail }) {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  const fmt = useFmt();
  const groups = useCustomerGroups(business.id);
  const group = groups.data?.find((g) => g.id === (b.groupId ?? b.customer.groupId));
  return (
    <div className="flex flex-col gap-2">
      <dl className="-mt-2 flex flex-col divide-y divide-border-subtle border-b border-border-subtle text-sm">
        <SummaryRow label={words.summary.service}>
          <span className="flex min-w-0 items-center gap-2">
            <ColorDot color={b.service.color} />
            <span className="min-w-0 truncate font-medium">
              {b.service.name}
              {b.option && <span className="font-normal text-muted-foreground"> · {b.option.name}</span>}
            </span>
            <span className="tnum ml-auto shrink-0 text-muted-foreground">
              {formatDuration(bookingMinutes(b))}
            </span>
          </span>
          <Buffers before={b.bufferBeforeMinutes} after={b.bufferAfterMinutes} />
        </SummaryRow>
        {b.addons.length > 0 && (
          <SummaryRow label={words.summary.addons}>
            {b.addons.map((a) => (
              <span key={a.id} className="flex justify-between gap-3">
                <span>
                  {a.name}
                  {a.extraMinutes ? ` (${formatDuration(a.extraMinutes)})` : ""}
                </span>
                <span className="tnum">{a.priceCents ? fmt.money(a.priceCents, { signed: true }) : ""}</span>
              </span>
            ))}
          </SummaryRow>
        )}
        {b.resources.length > 0 && (
          <SummaryRow label={words.summary.with}>
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              {b.resources.map((r) => (
                <span key={r.id} className="inline-flex items-center gap-1.5">
                  <ResourceKindIcon kind={r.kind} className="size-3.5 text-subtle-foreground" />
                  {r.name}
                </span>
              ))}
            </span>
          </SummaryRow>
        )}
        <SummaryRow label={v("customer", { title: true })}>
          {group && (
            <Badge tone="brand" className="w-fit">
              {group.name}
            </Badge>
          )}
          {b.customer.email && (
            <a
              href={`mailto:${b.customer.email}`}
              className="flex min-w-0 items-center gap-2 hover:text-muted-foreground pointer-coarse:min-h-11"
            >
              <Mail className="size-3.5 shrink-0 text-subtle-foreground" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]">{b.customer.email}</span>
            </a>
          )}
          {b.customer.phone && (
            <a
              href={`tel:${b.customer.phone}`}
              className="tnum flex w-fit items-center gap-2 hover:text-muted-foreground pointer-coarse:min-h-11"
            >
              <Phone className="size-3.5 text-subtle-foreground" aria-hidden /> {b.customer.phone}
            </a>
          )}
          {!b.customer.email && !b.customer.phone && (
            <span className="text-muted-foreground">{words.summary.noContact}</span>
          )}
          <Button asChild variant="link" size="xs" className="w-fit px-0 text-xs">
            <AppLink href={`/dashboard/${business.slug}/customers/${b.customer.id}`}>
              {words.summary.viewProfile}
            </AppLink>
          </Button>
        </SummaryRow>
      </dl>
      <p className="text-xs text-subtle-foreground">{BOOKED_FROM[b.source](fmt.dateTime(b.createdAt))}</p>
    </div>
  );
}

/** The gaps kept free before and after (nothing without them). */
function Buffers({ before, after }: { before: number; after: number }) {
  if (before <= 0 && after <= 0) return null;
  const { gap } = words.summary;
  return (
    <p className="text-xs text-subtle-foreground">
      {before > 0 && after > 0 ? gap.both(before, after) : before > 0 ? gap.before(before) : gap.after(after)}
    </p>
  );
}

function CustomerNote({ notes }: { notes: string | null }) {
  const { v } = useVocabulary();
  if (!notes) return null;
  return (
    <PanelSection title={words.customerNote(v("customer"))}>
      <p className="rounded-lg bg-surface-sunken px-3 py-2 text-sm whitespace-pre-wrap">{notes}</p>
    </PanelSection>
  );
}

/** One answer to a booking question; sensitive answers are hidden until shown. */
function Answer({ label, value, sensitive }: { label: string; value: string; sensitive: boolean }) {
  const [shown, setShown] = useState(!sensitive);
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg text-sm",
        sensitive && "border border-warning-border/70 bg-warning-soft/40 px-3 py-2.5",
      )}
    >
      <dt className="flex items-center justify-between gap-2 text-muted-foreground">
        <span>{label}</span>
        {sensitive && <SensitiveMark />}
      </dt>
      <dd className="flex items-start justify-between gap-2">
        {shown ? (
          <span className="whitespace-pre-wrap">
            {value || <span className="text-subtle-foreground">—</span>}
          </span>
        ) : (
          <span aria-label={words.answers.hidden} className="text-subtle-foreground select-none">
            ••••••••••
          </span>
        )}
        {sensitive && (
          <IconButton
            size="xs"
            label={shown ? words.answers.hide : words.answers.show}
            onClick={() => setShown((s) => !s)}
          >
            {shown ? <EyeOff /> : <Eye />}
          </IconButton>
        )}
      </dd>
    </div>
  );
}
