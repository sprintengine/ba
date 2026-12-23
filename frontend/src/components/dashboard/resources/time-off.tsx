"use client";

import { useId, useState } from "react";
import { useController, useForm, useFormContext, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarOff, Clock, Plus } from "lucide-react";
import type { AvailabilityOverride, AvailabilityOverrideInput } from "@/lib/api/types";
import {
  useClosures,
  useCreateClosure,
  useCreateResourceOverride,
  useDeleteOverride,
  useResourceAvailability,
} from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { timeOff as copy } from "@/lib/copy/services";
import { todayInTz } from "@/lib/format/datetime";
import { ErrorState } from "@/components/common/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { FormDialog } from "@/components/ui/form-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { applyApiErrors, FormField, FormRootError } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioCard, RadioCards } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeInput } from "@/components/ui/time-input";
import { toast } from "@/components/ui/toast";
import { withToast } from "@/components/common/with-toast";
import { useFmt } from "../common";
import {
  OVERRIDE_KIND_LABEL,
  overrideKind,
  timeOffDefaults,
  timeOffReady,
  timeOffSchema,
  timeOffTimeError,
  timeOffToInput,
  type TimeOffValues,
} from "@/lib/availability/time-off";

/** Date exceptions for one resource: days off, partial unavailability, extra hours. */
export function TimeOff({
  resourceId,
  editable,
  person = true,
}: {
  resourceId: string;
  editable: boolean;
  /** A room or a machine has closures, not time off. */
  person?: boolean;
}) {
  const business = useCurrentBusiness();
  const availability = useResourceAvailability(business.id, resourceId);
  const create = useCreateResourceOverride(business.id, resourceId);
  const today = todayInTz(business.timezone);
  const [adding, setAdding] = useState(false);
  if (availability.isPending)
    return (
      <div role="status" aria-label={copy.loading}>
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  if (availability.isError)
    return <ErrorState error={availability.error} onRetry={() => availability.refetch()} />;
  const upcoming = availability.data.overrides
    .filter((o) => o.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? "").localeCompare(b.startTime ?? ""));
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-4.5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-tight">{person ? copy.title : copy.titleRoom}</h3>
          <p className="text-xs text-muted-foreground">{copy.body}</p>
        </div>
        {editable && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus /> {copy.add}
          </Button>
        )}
      </div>
      <OverrideList
        items={upcoming}
        editable={editable}
        empty={<p className="text-sm text-muted-foreground">{person ? copy.none : copy.noneRoom}</p>}
      />
      <OverrideDialog
        open={adding}
        onOpenChange={setAdding}
        allowExtra
        title={copy.form.title}
        onSubmit={async (input) => {
          await create.mutateAsync(input);
          toast.success(copy.added);
        }}
      />
    </section>
  );
}

/** Business-wide closures (bank holidays etc.) — admins only. */
export function Closures({ editable }: { editable: boolean }) {
  const business = useCurrentBusiness();
  const closures = useClosures(business.id);
  const create = useCreateClosure(business.id);
  const today = todayInTz(business.timezone);
  const [adding, setAdding] = useState(false);
  const upcoming = (closures.data ?? [])
    .filter((o) => o.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{copy.closures.title}</h2>
          <p className="text-sm text-muted-foreground">{copy.closures.body}</p>
        </div>
        {editable && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <CalendarOff /> {copy.closures.add}
          </Button>
        )}
      </div>
      {closures.isPending ? (
        <div role="status" aria-label={copy.closures.loading}>
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : closures.isError ? (
        <ErrorState error={closures.error} onRetry={() => closures.refetch()} />
      ) : (
        <OverrideList
          items={upcoming}
          editable={editable}
          empty={
            <div className="rounded-xl border border-dashed border-border-strong">
              <EmptyState
                size="sm"
                icon={<CalendarOff />}
                title={copy.closures.emptyTitle}
                description={copy.closures.emptyBody}
              />
            </div>
          }
        />
      )}
      <OverrideDialog
        open={adding}
        onOpenChange={setAdding}
        title={copy.closures.formTitle}
        onSubmit={async (input) => {
          await create.mutateAsync(input);
          toast.success(copy.closures.added);
        }}
      />
    </section>
  );
}

function OverrideList({
  items,
  editable,
  empty,
}: {
  items: AvailabilityOverride[];
  editable: boolean;
  empty: React.ReactNode;
}) {
  const business = useCurrentBusiness();
  const fmt = useFmt();
  const remove = useDeleteOverride(business.id);
  if (items.length === 0) return empty;
  return (
    <ul className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
      {items.map((o) => {
        const kind = overrideKind(o);
        return (
          <li key={o.id} className="flex items-center gap-3 py-2.5">
            <span className="flex size-9 shrink-0 flex-col items-center justify-center rounded-lg bg-muted leading-none">
              <span className="text-2xs font-medium text-muted-foreground uppercase">
                {fmt.date(o.date, "weekday")}
              </span>
              <span className="tnum text-sm font-semibold">{Number(o.date.slice(8))}</span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 text-sm font-medium">
                {fmt.day(o.date)}
                <Badge
                  tone={kind === "extra" ? "success" : kind === "off" ? "neutral" : "warning"}
                  className="h-5"
                >
                  {OVERRIDE_KIND_LABEL[kind]}
                </Badge>
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {o.startTime && o.endTime ? `${o.startTime}–${o.endTime}` : copy.allDay}
                {o.reason ? ` · ${o.reason}` : ""}
              </span>
            </span>
            {editable && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={copy.removeDate(fmt.day(o.date))}
                loading={remove.isPending && remove.variables === o.id}
                onClick={async () => {
                  await withToast(() => remove.mutateAsync(o.id), copy.removed);
                }}
              >
                {copy.remove}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function OverrideDialog({
  open,
  onOpenChange,
  onSubmit,
  allowExtra,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: AvailabilityOverrideInput) => Promise<void>;
  allowExtra?: boolean;
  title: string;
}) {
  const business = useCurrentBusiness();
  const today = todayInTz(business.timezone);
  const form = useForm<TimeOffValues>({
    resolver: zodResolver(timeOffSchema),
    defaultValues: timeOffDefaults(today),
  });
  const values = useWatch({ control: form.control }) as TimeOffValues;
  const timed = values.kind !== "off";

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      form={form}
      title={title}
      description={copy.form.body}
      submitLabel={copy.form.save}
      submitDisabled={!timeOffReady(values)}
      onSubmit={async (v) => {
        if (!v.date) return;
        try {
          await onSubmit(timeOffToInput({ ...v, date: v.date }));
          onOpenChange(false);
          form.reset({ ...v, reason: "" });
        } catch (err) {
          applyApiErrors(form, err);
        }
      }}
    >
      <FormField<TimeOffValues, "date"> name="date" label={copy.form.date}>
        {(field) => (
          <DatePicker
            value={field.value}
            onValueChange={field.onChange}
            min={today}
            timeZone={business.timezone}
          />
        )}
      </FormField>
      <FormField<TimeOffValues, "kind"> name="kind" label={copy.form.kind}>
        {(field) => (
          <RadioCards value={field.value} onValueChange={field.onChange} columns={allowExtra ? 3 : 2}>
            <RadioCard
              value="off"
              icon={<CalendarOff />}
              title={allowExtra ? copy.kinds.off : copy.allDay}
              className="p-3"
            />
            <RadioCard value="partial" icon={<Clock />} title={copy.kinds.partial} className="p-3" />
            {allowExtra && (
              <RadioCard value="extra" icon={<Plus />} title={copy.kinds.extra} className="p-3" />
            )}
          </RadioCards>
        )}
      </FormField>
      {timed && <TimeRangeField label={values.kind === "extra" ? copy.form.working : copy.form.notWorking} />}
      <FormField<TimeOffValues, "reason">
        name="reason"
        label={copy.form.note}
        optional
        help={copy.form.noteHelp}
      >
        {(field) => <Input {...field} placeholder={copy.form.notePlaceholder} />}
      </FormField>
      <FormRootError />
    </FormDialog>
  );
}

/** From–until times, checked as they change; the server's errors on either time show here too. */
function TimeRangeField({ label }: { label: string }) {
  const form = useFormContext<TimeOffValues>();
  const { field: start, fieldState: startState } = useController({
    control: form.control,
    name: "startTime",
  });
  const { field: end, fieldState: endState } = useController({ control: form.control, name: "endTime" });
  const kind = useWatch({ control: form.control, name: "kind" });
  // The start takes the Field's id (its label points there); the end needs its own.
  const endId = useId();
  const error =
    timeOffTimeError({ kind, startTime: start.value, endTime: end.value }) ??
    startState.error?.message ??
    endState.error?.message;
  return (
    <Field label={label} error={error}>
      <div className="flex items-center gap-2">
        <div className="w-32 shrink-0">
          <TimeInput value={start.value} onValueChange={start.onChange} aria-label={copy.form.from(label)} />
        </div>
        <span className="text-subtle-foreground">–</span>
        <TimeInput
          id={endId}
          value={end.value}
          onValueChange={end.onChange}
          aria-label={copy.form.until(label)}
        />
      </div>
    </Field>
  );
}
