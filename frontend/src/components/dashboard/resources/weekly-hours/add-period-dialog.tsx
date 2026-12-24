"use client";

import { useState } from "react";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { weeklyHours } from "@/lib/copy/services";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";

const copy = weeklyHours.season;

/** Pick the dates of a new seasonal schedule. */
export function AddPeriodDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (from: string, until: string | null) => void;
}) {
  const business = useCurrentBusiness();
  const [from, setFrom] = useState<string | null>(null);
  const [until, setUntil] = useState<string | null>(null);
  const error = from && until && until < from ? copy.endBeforeStart : undefined;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.body}</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <Field label={copy.from}>
            <DatePicker value={from} onValueChange={setFrom} timeZone={business.timezone} />
          </Field>
          <Field label={copy.until} optional error={error}>
            <DatePicker
              value={until}
              onValueChange={setUntil}
              min={from ?? undefined}
              timeZone={business.timezone}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={!from || !!error}
            onClick={() => {
              onAdd(from!, until);
              onOpenChange(false);
              setFrom(null);
              setUntil(null);
            }}
          >
            {copy.add}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
