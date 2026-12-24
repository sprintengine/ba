"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { noticeLabel } from "@/lib/catalog/durations";
import { serviceForm } from "@/lib/copy/services";
import { formatDuration } from "@/lib/format";
import type { ServiceFormValues as V } from "@/lib/services/service-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NumberInput } from "@/components/ui/number-input";
import { ServiceReleaseNote } from "../../releases/service-release-note";
import { useVocabulary } from "@/lib/vocabulary";
import { SettingFieldRow, SettingFormRow } from "../../settings/setting-rows";
import { Section } from "./section";

const INTERVALS = [5, 10, 15, 20, 30, 45, 60, 90, 120];
const NOTICE = [0, 30, 60, 120, 240, 720, 1440, 2880, 10080];
const copy = serviceForm.timing;

function Minutes({
  name,
  label,
  help,
  min = 0,
  required,
}: {
  name: "durationMinutes" | "bufferBeforeMinutes" | "bufferAfterMinutes";
  label: string;
  help?: string;
  min?: number;
  required?: boolean;
}) {
  return (
    <SettingFormRow<V, typeof name> name={name} label={label} help={help} required={required}>
      {(field) => (
        <NumberInput
          mode="decimal"
          value={field.value}
          onValueChange={(n) => field.onChange(n ?? 0)}
          min={min}
          unit={copy.minutes}
        />
      )}
    </SettingFormRow>
  );
}

/** `serviceId`: the service being edited (null for a new one), to show the release schedules covering it. */
export function TimingSection({ serviceId = null }: { serviceId?: string | null }) {
  const { v } = useVocabulary();
  const form = useFormContext<V>();
  const capacity = useWatch({ control: form.control, name: "capacity" });
  return (
    <Section title={copy.title} description={copy.body(v("customer"))} rows>
      <Minutes name="durationMinutes" label={copy.length} min={5} required />
      <Minutes name="bufferBeforeMinutes" label={copy.gapBefore} />
      <Minutes name="bufferAfterMinutes" label={copy.gapAfter} />
      <SettingFormRow<V, "slotIntervalMinutes">
        name="slotIntervalMinutes"
        label={copy.startEvery}
        help={copy.startEveryHelp}
      >
        {(field) => (
          <Select
            value={field.value === null ? "auto" : String(field.value)}
            onValueChange={(val) => field.onChange(val === "auto" ? null : Number(val))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">{copy.startAuto}</SelectItem>
              {INTERVALS.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {copy.startEachTime(formatDuration(m))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </SettingFormRow>
      <SettingFormRow<V, "minNoticeMinutes">
        name="minNoticeMinutes"
        label={copy.notice}
        help={copy.noticeHelp}
      >
        {(field) => (
          <Select
            value={field.value === null ? "default" : String(field.value)}
            onValueChange={(val) => field.onChange(val === "default" ? null : Number(val))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{copy.sameAsRules}</SelectItem>
              {NOTICE.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {noticeLabel(n)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </SettingFormRow>
      <SettingFormRow<V, "maxAdvanceDays"> name="maxAdvanceDays" label={copy.ahead} help={copy.aheadHelp}>
        {(field) => (
          <NumberInput
            mode="decimal"
            value={field.value}
            onValueChange={field.onChange}
            min={1}
            placeholder={copy.aheadPlaceholder}
            unit={copy.days}
          />
        )}
      </SettingFormRow>
      <ServiceReleaseNote serviceId={serviceId} />
      <SettingFieldRow fit label={copy.group} help={copy.groupHelp}>
        <Switch
          checked={capacity > 1}
          onCheckedChange={(c) => form.setValue("capacity", c ? 8 : 1, { shouldDirty: true })}
        />
      </SettingFieldRow>
      {capacity > 1 && (
        <SettingFormRow<V, "capacity"> name="capacity" label={copy.places}>
          {(field) => (
            <NumberInput
              mode="decimal"
              value={field.value}
              // At least 2 while typing too: emptying the field or typing the "1" of "12" must not end the group
              // session (capacity 1), which would hide this field mid-edit. Blurring clamps the text to 2 as well.
              onValueChange={(n) => field.onChange(Math.max(n ?? 2, 2))}
              min={2}
            />
          )}
        </SettingFormRow>
      )}
    </Section>
  );
}
