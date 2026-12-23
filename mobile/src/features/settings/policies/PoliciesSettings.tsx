import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm, useWatch, type Control } from "react-hook-form";
import { bookingRules as copy } from "@shared/copy/settings";
import type { Policies } from "@shared/api/types";
import { useUpdateBusiness } from "@shared/api/hooks/use-business";
import { usePaymentsStatus } from "@shared/api/hooks/use-payments";
import { useBusinessContext } from "@shared/business/business-context";
import { flattenFieldErrors } from "@shared/settings/api-fields";
import { policiesSchema, policySummary } from "@shared/settings/policies-form";
import { useVocabulary } from "@shared/vocabulary";
import { Section, Select, Text } from "~/ui";
import {
  applyApiErrors,
  FormNumberField,
  FormRootError,
  FormSwitch,
  HeaderButton,
  SaveBar,
  useSaveFeedback,
  useUnsavedChangesGuard,
} from "~/ui/form";
import { SettingsPage } from "../SettingsPage";
import { noticeOptions, refundOptions, STRIPE_MIN_HOLD } from "./policies";

/** Settings › Booking policies (the website's PoliciesSettings): notice, how far ahead, cancelling, unpaid holds. */
export function PoliciesSettings() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const update = useUpdateBusiness(business.id);
  const payments = usePaymentsStatus(business.id);
  const feedback = useSaveFeedback();
  const form = useForm<Policies>({ resolver: zodResolver(policiesSchema), defaultValues: business.policies });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChangesGuard(isDirty);
  const values = useWatch({ control: form.control }) as Policies;
  const stripe = payments.data?.provider === "stripe";

  const submit = form.handleSubmit(async (p) => {
    // The website's field clamps to Stripe's minimum; here it's said on the field instead.
    if (stripe && p.holdMinutes < STRIPE_MIN_HOLD) {
      form.setError("holdMinutes", { message: copy.paying.keepHelpStripe }, { shouldFocus: true });
      return;
    }
    try {
      const saved = await update.mutateAsync({ policies: p });
      form.reset(saved.policies);
      feedback.saved("Booking rules saved");
    } catch (err) {
      applyApiErrors(form, flattenFieldErrors(err, ["policies"]));
    }
  });

  return (
    <SettingsPage
      segment="policies"
      headerRight={() => (
        <HeaderButton
          label="Save"
          primary
          testID="settings-save"
          disabled={!isDirty}
          loading={isSubmitting}
          onPress={() => void submit()}
        />
      )}
    >
      <Section title={copy.when.title} description={copy.when.body}>
        <NumberSelect
          control={form.control}
          name="minNoticeMinutes"
          label={copy.when.notice}
          testID="policies-notice"
          options={noticeOptions}
          help={copy.when.noticeHelp}
        />
        <FormNumberField
          control={form.control}
          name="maxAdvanceDays"
          label={copy.when.ahead}
          testID="policies-max-advance"
          unit={copy.when.days}
          hint={copy.when.aheadHelp}
        />
        <FormSwitch
          control={form.control}
          name="nextAvailableOnly"
          label={copy.when.nextOnly}
          testID="policies-next-only"
          description={copy.when.nextOnlyHelp(v("customers", { title: true }))}
        />
        <FormSwitch
          control={form.control}
          name="requireCustomerPhone"
          label={copy.when.phone}
          testID="policies-require-phone"
          description={copy.when.phoneHelp}
        />
      </Section>

      <Section
        title={copy.cancelling.title}
        description={policySummary(values, v("customers", { title: true }))}
        testID="policies-summary"
      >
        <FormSwitch
          control={form.control}
          name="allowCustomerCancel"
          label={copy.cancelling.cancel}
          testID="policies-allow-cancel"
          description={copy.cancelling.cancelHelp}
        />
        <FormSwitch
          control={form.control}
          name="allowCustomerReschedule"
          label={copy.cancelling.move}
          testID="policies-allow-reschedule"
          description={copy.cancelling.moveHelp}
        />
        <FormNumberField
          control={form.control}
          name="cancellationNoticeHours"
          label={copy.cancelling.freeUntil}
          testID="policies-cancel-hours"
          unit={copy.cancelling.hours}
          hint={copy.cancelling.freeUntilHelp}
        />
        <NumberSelect
          control={form.control}
          name="lateCancellationRefundPercent"
          label={copy.cancelling.late}
          testID="policies-refund"
          options={refundOptions}
          help={copy.cancelling.lateHelp}
        />
        <Text variant="footnote" tone="subtle">
          {copy.cancelling.note}
        </Text>
      </Section>

      <Section title={copy.paying.title} description={copy.paying.body(v("customer"))}>
        <FormNumberField
          control={form.control}
          name="holdMinutes"
          label={copy.paying.keep}
          testID="policies-hold"
          unit={copy.paying.minutes}
          unitLabel="minutes"
          hint={stripe ? copy.paying.keepHelpStripe : copy.paying.keepHelp}
        />
      </Section>

      <FormRootError control={form.control} />
      <SaveBar
        dirty={isDirty}
        saving={isSubmitting}
        onSave={() => void submit()}
        onDiscard={() => form.reset(business.policies)}
      />
    </SettingsPage>
  );
}

/** A number chosen from a list (the website's Select over numbers); the current value is always offered. */
function NumberSelect({
  control,
  name,
  label,
  options,
  help,
  testID,
}: {
  control: Control<Policies>;
  name: "minNoticeMinutes" | "lateCancellationRefundPercent";
  label: string;
  options: (current: number) => { value: string; label: string }[];
  help: string;
  testID: string;
}) {
  const { field, fieldState } = useController({ control, name });
  return (
    <>
      <Select
        label={label}
        testID={testID}
        value={String(field.value)}
        options={options(field.value)}
        onChange={(value) => field.onChange(Number(value))}
        error={fieldState.error?.message}
      />
      <Text variant="footnote" tone="subtle">
        {help}
      </Text>
    </>
  );
}
