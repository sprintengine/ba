"use client";

import { copyText } from "@/lib/utils";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, CreditCard, ExternalLink, Info } from "lucide-react";
import { useConnectPayments, usePaymentsStatus } from "@/lib/api/hooks";
import { errorMessage, isApiError } from "@/lib/api/client";
import { doneStep } from "@/lib/copy/setup";
import { BusinessTile } from "@/components/shells/business-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import type { CreatedBusiness } from "./draft-storage";
import { PUBLIC_HOST } from "./slug-field";

export function SuccessStep({ business, onLeave }: { business: CreatedBusiness; onLeave: () => void }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const href = `${origin}/${business.slug}`;
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (await copyText(href)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error(doneStep.copyFailed);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl animate-rise flex-col items-stretch gap-8">
      <div className="flex flex-col items-center gap-5 text-center">
        <span className="relative flex size-16 items-center justify-center">
          <span
            aria-hidden
            className="absolute inset-0 rounded-full bg-success/20 [animation-duration:2s] [animation-iteration-count:2] motion-safe:animate-ping"
          />
          <span
            aria-hidden
            className="absolute -inset-3 rounded-full border border-success-border opacity-60"
          />
          <span className="relative flex size-16 items-center justify-center rounded-full bg-success text-success-foreground shadow-button">
            <Check aria-hidden className="size-7 motion-safe:animate-pop-in" strokeWidth={2.5} />
          </span>
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">
            {doneStep.title(business.name)}
          </h1>
          <p className="text-base text-pretty text-muted-foreground">{doneStep.intro}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-3">
          <BusinessTile name={business.name} color={business.primaryColor} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{doneStep.address}</p>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="block truncate font-mono text-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              {PUBLIC_HOST}/{business.slug}
            </a>
          </div>
          <IconButton
            label={copied ? doneStep.copied : doneStep.copy}
            variant="secondary"
            size="md"
            onClick={copy}
          >
            {copied ? <Check className="text-success" /> : <Copy />}
          </IconButton>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button asChild variant="secondary" block>
            <a href={href} target="_blank" rel="noreferrer">
              <ExternalLink />
              {doneStep.open}
            </a>
          </Button>
          <Button variant="secondary" block onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? doneStep.linkCopied : doneStep.copy}
          </Button>
        </div>
        <span aria-live="polite" className="sr-only">
          {copied ? doneStep.linkCopiedSpoken : ""}
        </span>
      </div>

      <PaymentsCard business={business} onLeave={onLeave} />

      <div className="flex flex-col items-center gap-3">
        <Button asChild variant="primary" size="lg" className="w-full sm:w-auto">
          <Link href={`/dashboard/${business.slug}`} onClick={onLeave}>
            {doneStep.dashboard}
            <ArrowRight />
          </Link>
        </Button>
        <p className="text-xs text-muted-foreground">{doneStep.dashboardHelp}</p>
      </div>
    </div>
  );
}

function PaymentsCard({ business, onLeave }: { business: CreatedBusiness; onLeave: () => void }) {
  const status = usePaymentsStatus(business.id, { retry: false });
  const connect = useConnectPayments(business.id);
  const [notConfigured, setNotConfigured] = useState(false);

  async function start() {
    const returnUrl = `${window.location.origin}/dashboard/${business.slug}/settings/payments`;
    try {
      const { url } = await connect.mutateAsync({ returnUrl });
      // Stripe returns to the dashboard; a saved onboarding would reopen this screen on the next visit.
      onLeave();
      window.location.assign(url);
    } catch (err) {
      if (isApiError(err) && err.code === "PAYMENTS_NOT_CONFIGURED") setNotConfigured(true);
      else toast.error(errorMessage(err));
    }
  }

  const provider = notConfigured ? "none" : status.data?.provider;
  const ready = status.data?.chargesEnabled;

  let body: React.ReactNode;
  if (status.isPending && !notConfigured) {
    body = (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3.5 w-full" />
      </div>
    );
  } else if (provider === "none") {
    body = (
      <>
        <CardText title={doneStep.payments.offTitle}>
          {doneStep.payments.offBody}
          {business.hasPaidServices ? ` ${doneStep.payments.offOthers}` : ""}
        </CardText>
      </>
    );
  } else if (ready) {
    const dev = provider === "dev";
    body = (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardText
          title={doneStep.payments.readyTitle}
          badge={
            <Badge tone={dev ? "info" : "success"}>
              {dev ? doneStep.payments.testMode : doneStep.payments.connected}
            </Badge>
          }
        >
          {dev ? doneStep.payments.testReadyBody : doneStep.payments.readyBody}
        </CardText>
        <Button variant="secondary" onClick={start} loading={connect.isPending} className="shrink-0">
          {doneStep.payments.settings}
          <ArrowRight />
        </Button>
      </div>
    );
  } else {
    const dev = provider === "dev";
    body = (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardText
          title={doneStep.payments.title}
          badge={
            business.hasPaidServices ? <Badge tone="warning">{doneStep.payments.needed}</Badge> : undefined
          }
        >
          {dev
            ? doneStep.payments.testBody
            : status.data?.canConnectExisting
              ? doneStep.payments.connectOrCreate
              : doneStep.payments.connect}
        </CardText>
        <SetUpPayments
          business={business}
          choose={!!status.data?.canConnectExisting}
          loading={connect.isPending}
          onStart={start}
          onLeave={onLeave}
        />
      </div>
    );
  }

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {provider === "none" ? (
          <Info aria-hidden className="size-4" />
        ) : (
          <CreditCard aria-hidden className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">{body}</div>
    </div>
  );
}

function CardText({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        {title}
        {badge}
      </p>
      <p className="text-sm text-pretty text-muted-foreground">{children}</p>
    </div>
  );
}

/**
 * doneStep.payments.setUp: straight to Stripe's onboarding, or, when an existing Stripe account can be connected too, to the
 * payments page that asks which.
 */
function SetUpPayments({
  business,
  choose,
  loading,
  onStart,
  onLeave,
}: {
  business: CreatedBusiness;
  choose: boolean;
  loading: boolean;
  onStart: () => void;
  onLeave: () => void;
}) {
  const variant = business.hasPaidServices ? "brand" : "secondary";
  return choose ? (
    <Button asChild variant={variant} className="shrink-0">
      <Link href={`/dashboard/${business.slug}/settings/payments`} onClick={onLeave}>
        {doneStep.payments.setUp}
        <ArrowRight />
      </Link>
    </Button>
  ) : (
    <Button variant={variant} onClick={onStart} loading={loading} className="shrink-0">
      {doneStep.payments.setUp}
      <ArrowRight />
    </Button>
  );
}
