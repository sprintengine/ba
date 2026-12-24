"use client";

import { bookingDetail, bookingToPay as words } from "@/lib/copy/dashboard";
import { copyText } from "@/lib/utils";
import { Copy, Link2, Timer } from "lucide-react";
import type { CreatedBooking } from "@/lib/api/types";
import { useVocabulary } from "@/lib/vocabulary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { useFmt } from "../common";

const link = bookingDetail.paymentLink;

/** Success state for a booking that waits for online payment: the link to share. */
export function HeldForPayment({
  booking,
  checkoutUrl,
  emailed,
  onView,
  onDone,
}: {
  booking: CreatedBooking;
  checkoutUrl: string;
  emailed: boolean;
  onView?: () => void;
  onDone: () => void;
}) {
  const { v } = useVocabulary();
  const fmt = useFmt();
  const copy = async () => {
    if (await copyText(checkoutUrl)) toast.success(link.copied);
    else toast.error(link.copyFailed);
  };
  return (
    <>
      <SheetHeader>
        <SheetTitle>{words.title(v("booking", { title: true }))}</SheetTitle>
        <SheetDescription>
          {booking.customer.name} · {booking.service.name} · {fmt.date(booking.start, "dayMonth")},{" "}
          {fmt.time(booking.start)}
        </SheetDescription>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
        {booking.holdExpiresAt && (
          <p className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-soft px-3 py-2.5 text-sm text-warning-soft-foreground">
            <Timer className="mt-0.5 size-4 shrink-0" aria-hidden />
            {words.body(
              fmt.time(booking.holdExpiresAt),
              v("customer"),
              booking.depositCents
                ? words.deposit(fmt.money(booking.depositCents, { currency: booking.currency }))
                : fmt.money(booking.priceCents, { currency: booking.currency }),
            )}
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Link2 className="size-4 text-subtle-foreground" aria-hidden /> {link.title}
          </span>
          <Input
            readOnly
            aria-label={link.title}
            value={checkoutUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono text-xs text-muted-foreground"
          />
          <p className="text-sm text-muted-foreground">
            {emailed ? words.linkEmailed(booking.customer.email ?? "") : words.linkToSend(v("customer"))}
          </p>
          <div>
            <Button variant="secondary" onClick={copy}>
              <Copy /> {link.copy}
            </Button>
          </div>
        </div>
      </div>
      <SheetFooter className="justify-end gap-2">
        {onView && (
          <Button variant="secondary" onClick={onView}>
            {words.view(v("booking"))}
          </Button>
        )}
        <Button variant="primary" onClick={onDone}>
          {words.done}
        </Button>
      </SheetFooter>
    </>
  );
}
