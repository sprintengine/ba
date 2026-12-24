"use client";

import { useState } from "react";
import type { Booking } from "@/lib/api/types";
import { useDeclineBooking } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { declineBooking as words } from "@/lib/copy/dashboard";
import { useVocabulary } from "@/lib/vocabulary";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { withToast } from "@/components/common/with-toast";
import { useFmt } from "../common";
import { paidInPersonNote, refundableOnline } from "@/lib/dashboard/booking-copy";

/** Decline a pending request, with an optional reason that is quoted in the email to the customer. */
export function DeclineBookingDialog({
  booking,
  open,
  onOpenChange,
  onDeclined,
}: {
  booking: Pick<
    Booking,
    | "id"
    | "start"
    | "customer"
    | "service"
    | "amountPaidCents"
    | "amountPaidInPersonCents"
    | "amountRefundedCents"
    | "currency"
  >;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeclined?: () => void;
}) {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  const fmt = useFmt();
  const decline = useDeclineBooking(business.id);
  const [reason, setReason] = useState("");
  const paid = refundableOnline(booking);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(o) => {
        if (!decline.isPending) onOpenChange(o);
      }}
      title={words.title(v("booking"))}
      description={`${booking.customer.name} · ${booking.service.name} · ${fmt.date(booking.start, "dayMonth")}, ${fmt.time(booking.start)}. ${words.body(v("customer"))}${
        paid > 0 ? words.refund(fmt.money(paid)) : ""
      }${paidInPersonNote(booking)}`}
      confirmLabel={words.confirm}
      cancelLabel={words.keep}
      destructive
      loading={decline.isPending}
      onConfirm={async () => {
        const declined = await withToast(
          () => decline.mutateAsync({ id: booking.id, reason }),
          words.done(v("booking", { title: true })),
        );
        if (!declined) return;
        setReason("");
        onOpenChange(false);
        onDeclined?.();
      }}
    >
      <Field label={words.reason} optional help={words.reasonHelp(v("customer"))}>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder={words.reasonPlaceholder}
        />
      </Field>
    </ConfirmDialog>
  );
}
