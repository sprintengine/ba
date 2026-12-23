"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Policies } from "@/lib/api/types";
import { usePaymentsStatus, useUpdateBusiness } from "@/lib/api/hooks";
import { useBusinessContext } from "@/lib/business/business-context";
import { noticeLabel } from "@/lib/catalog/durations";
import { bookingRules as copy } from "@/lib/copy/settings";
import { flattenFieldErrors } from "@/lib/settings/api-fields";
import { policiesSchema, policySummary } from "@/lib/settings/policies-form";
import { useVocabulary } from "@/lib/vocabulary";
import { applyApiErrors, Form, FormRootError } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NumberInput } from "@/components/ui/number-input";
import { SaveBar, SettingFormRow, SettingGroup, SettingsHeader, settingsStack } from "./settings-common";

const NOTICE = [0, 30, 60, 120, 240, 720, 1440, 2880, 10080];

export function PoliciesSettings() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const update = useUpdateBusiness(business.id);
  const payments = usePaymentsStatus(business.id);
  const form = useForm<Policies>({ resolver: zodResolver(policiesSchema), defaultValues: business.policies });
  const values = useWatch({ control: form.control }) as Policies;
  const stripe = payments.data?.provider === "stripe";

  return (
    <>
      <SettingsHeader segment="policies" />
      <Form
        form={form}
        className={settingsStack}
        onSubmit={async (p) => {
          try {
            const saved = await update.mutateAsync({ policies: p });
            form.reset(saved.policies);
          } catch (err) {
            applyApiErrors(form, flattenFieldErrors(err, ["policies"]));
          }
        }}
      >
        <SettingGroup title={copy.when.title} description={copy.when.body}>
          <SettingFormRow<Policies, "minNoticeMinutes">
            name="minNoticeMinutes"
            label={copy.when.notice}
            help={copy.when.noticeHelp}
          >
            {(field) => (
              <Select value={String(field.value)} onValueChange={(x) => field.onChange(Number(x))}>
                <SelectTrigger ref={field.ref}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...new Set([...NOTICE, field.value])]
                    .sort((a, b) => a - b)
                    .map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {noticeLabel(m)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          </SettingFormRow>
          <SettingFormRow<Policies, "maxAdvanceDays">
            name="maxAdvanceDays"
            label={copy.when.ahead}
            help={copy.when.aheadHelp}
          >
            {(field) => (
              <NumberInput
                ref={field.ref}
                mode="decimal"
                value={field.value}
                onValueChange={(n) => field.onChange(n ?? 0)}
                min={1}
                unit={copy.when.days}
              />
            )}
          </SettingFormRow>
          <SettingFormRow<Policies, "nextAvailableOnly">
            name="nextAvailableOnly"
            fit
            label={copy.when.nextOnly}
            help={copy.when.nextOnlyHelp(v("customers", { title: true }))}
          >
            {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
          </SettingFormRow>
          <SettingFormRow<Policies, "requireCustomerPhone">
            name="requireCustomerPhone"
            fit
            label={copy.when.phone}
            help={copy.when.phoneHelp}
          >
            {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
          </SettingFormRow>
        </SettingGroup>

        <SettingGroup
          title={copy.cancelling.title}
          description={policySummary(values, v("customers", { title: true }))}
          note={copy.cancelling.note}
        >
          <SettingFormRow<Policies, "allowCustomerCancel">
            name="allowCustomerCancel"
            fit
            label={copy.cancelling.cancel}
            help={copy.cancelling.cancelHelp}
          >
            {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
          </SettingFormRow>
          <SettingFormRow<Policies, "allowCustomerReschedule">
            name="allowCustomerReschedule"
            fit
            label={copy.cancelling.move}
            help={copy.cancelling.moveHelp}
          >
            {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
          </SettingFormRow>
          <SettingFormRow<Policies, "cancellationNoticeHours">
            name="cancellationNoticeHours"
            label={copy.cancelling.freeUntil}
            help={copy.cancelling.freeUntilHelp}
          >
            {(field) => (
              <NumberInput
                ref={field.ref}
                mode="decimal"
                value={field.value}
                onValueChange={(n) => field.onChange(n ?? 0)}
                min={0}
                unit={copy.cancelling.hours}
              />
            )}
          </SettingFormRow>
          <SettingFormRow<Policies, "lateCancellationRefundPercent">
            name="lateCancellationRefundPercent"
            label={copy.cancelling.late}
            help={copy.cancelling.lateHelp}
          >
            {(field) => (
              <Select value={String(field.value)} onValueChange={(x) => field.onChange(Number(x))}>
                <SelectTrigger ref={field.ref}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...new Set([0, 25, 50, 75, 100, field.value])]
                    .sort((a, b) => a - b)
                    .map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {p === 0
                          ? copy.cancelling.lateNone
                          : p === 100
                            ? copy.cancelling.lateFull
                            : copy.cancelling.latePart(p)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          </SettingFormRow>
        </SettingGroup>

        <SettingGroup title={copy.paying.title} description={copy.paying.body(v("customers"))}>
          <SettingFormRow<Policies, "holdMinutes">
            name="holdMinutes"
            label={copy.paying.keep}
            help={stripe ? copy.paying.keepHelpStripe : copy.paying.keepHelp}
          >
            {(field) => (
              <NumberInput
                ref={field.ref}
                mode="decimal"
                value={field.value}
                onValueChange={(n) => field.onChange(n ?? 0)}
                min={stripe ? 30 : 5}
                unit={copy.paying.minutes}
              />
            )}
          </SettingFormRow>
        </SettingGroup>

        <FormRootError />
        <SaveBar dirty={form.formState.isDirty} onDiscard={() => form.reset(business.policies)} />
      </Form>
    </>
  );
}
