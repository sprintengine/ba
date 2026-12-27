"use client";

import { CalendarDays, Copy, Plus } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { Meter } from "@/components/ui/meter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Demo, Section, Specimen } from "./section";

export function FeedbackSection() {
  return (
    <Section
      id="feedback"
      title="Feedback"
      description="Notices, toasts (sonner), meters, skeletons, spinner, empty states."
    >
      <div className="flex flex-col gap-6">
        <Specimen component="notice" className="flex max-w-xl flex-col gap-3">
          <Notice title="Online bookings have stopped" action={<Button size="sm">See plans</Button>}>
            You have had 100 bookings this month.
          </Notice>
          <Notice tone="danger" title="We couldn't load the times">
            Check your connection and try again.
          </Notice>
          <Notice tone="info">Do you run a business on bookanything? You need a different address.</Notice>
          <Notice tone="success">Payments are connected.</Notice>
          <Notice tone="neutral">Bo can&apos;t help with that.</Notice>
        </Specimen>
        <Specimen component="meter" className="flex max-w-xl flex-col gap-3">
          <Meter label="Bookings this month" value={42} />
          <Meter label="Credits, running low" value={86} tone="warning" />
          <Meter label="Credits, used up" value={100} tone="danger" />
          <Meter label="Setup" kind="progress" value={60} />
          <Meter label="Sports massage" value={14} max={18} tone="chart" />
        </Specimen>
        <Demo label="Toasts">
          <Button
            variant="secondary"
            onClick={() =>
              toast.success("Booking confirmed", { description: "Alex Morgan · Thu 1 Oct, 09:00" })
            }
          >
            Success
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.error("That slot was just taken", { description: "Please choose another time." })
            }
          >
            Error
          </Button>
          <Button variant="secondary" onClick={() => toast.warning("Payments aren't connected yet")}>
            Warning
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast("Invitation sent", { action: { label: "Undo", onClick: () => {} } })}
          >
            With action
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.promise(new Promise((r) => setTimeout(r, 1200)), {
                loading: "Saving…",
                success: "Saved",
                error: "Failed",
              })
            }
          >
            Promise
          </Button>
        </Demo>
        <div className="grid gap-4 md:grid-cols-3">
          <Specimen component="skeleton">
            <Card className="gap-3 p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <SkeletonText lines={3} />
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner /> Loading availability…
              </div>
            </Card>
          </Specimen>
          <Specimen component="empty-state" className="md:col-span-2">
            <Card>
              <EmptyState
                icon={<CalendarDays />}
                title="No bookings yet"
                description="Share your booking page and they'll show up here."
                action={
                  <>
                    <Button variant="primary">
                      <Copy /> Copy link
                    </Button>
                    <Button variant="secondary">
                      <Plus /> Add booking
                    </Button>
                  </>
                }
              />
            </Card>
          </Specimen>
        </div>
      </div>
    </Section>
  );
}
