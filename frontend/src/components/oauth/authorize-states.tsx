"use client";

import { DeadEndMark } from "@/components/brand/logo";
import Link from "next/link";
import { LogoLoader } from "@/components/brand/logo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { consent } from "@/lib/copy/account";

/** Matches the consent card's layout while the request is checked. */
export function ConsentSkeleton() {
  return (
    <Card variant="panel" className="rounded-2xl" role="status" aria-busy aria-label={consent.loading}>
      <CardContent className="flex flex-col items-center gap-6 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Skeleton className="size-14 rounded-[28%]" />
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className="size-14 rounded-[28%]" />
        </div>
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="flex w-full flex-col gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <SkeletonText lines={2} className="flex-1" />
            </div>
          ))}
        </div>
        <div className="flex w-full gap-2">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 flex-1" />
        </div>
      </CardContent>
    </Card>
  );
}

/** Unknown app or unregistered redirect: explain and stop. Never redirects anywhere. */
export function InvalidAuthorizeRequest({ message }: { message: string }) {
  return (
    <div>
      <EmptyState
        size="lg"
        headingLevel={1}
        icon={<DeadEndMark />}
        title={consent.badLink}
        description={
          <>
            <span className="block">{message}</span>
            <span className="mt-2 block">{consent.badLinkHelp}</span>
          </>
        }
        action={
          <Button asChild variant="primary">
            <Link href="/my/bookings">{consent.bookings}</Link>
          </Button>
        }
      />
    </div>
  );
}

/** Shown briefly while the browser is sent back to the app. */
export function ReturningToApp() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
      <LogoLoader className="h-8" />
      {consent.returning}
    </div>
  );
}
