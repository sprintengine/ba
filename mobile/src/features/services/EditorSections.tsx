/** The service editor's settings sections (the website's basics, timing, pricing and rules sections). */
import { router, type Href } from "expo-router";
import { useController, useFormContext, useWatch } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { CalendarClock } from "lucide-react-native";
import { openingWords } from "@shared/copy/settings";
import { paymentChoices, serviceForm as copy } from "@shared/copy/services";
import { settingsMenu, sensitive } from "@shared/copy/dashboard";
import { useCustomerGroups, useQuestions } from "@shared/api/hooks/use-business";
import { useReleaseSchedules } from "@shared/api/hooks/use-releases";
import { useBusinessContext, usePermissions } from "@shared/business/business-context";
import { DEFAULT_LOCALE } from "@shared/format";
import { scheduleSummary, whoLabel } from "@shared/releases/text";
import {
  PAYMENT_MODE_LABEL,
  SERVICE_COLORS,
  type ServiceFormValues as V,
} from "@shared/services/service-form";
import { useVocabulary } from "@shared/vocabulary";
import { Badge, Banner, Button, NumberField, Section, Switch, Text } from "~/ui";
import {
  FormChipGroup,
  FormColorField,
  FormMoneyField,
  FormNumberField,
  FormRadioGroup,
  FormSelect,
  FormSwitch,
  FormTextField,
} from "~/ui/form";
import { space } from "~/ui/tokens";
import {
  coveringSchedules,
  groupChipLabel,
  groupChoices,
  intervalOptions,
  noticeOptions,
  questionsFor,
} from "./editor";
import { FieldRow, FormChoiceField } from "./editor-fields";

export function BasicsSection({ categories }: { categories: readonly string[] }) {
  const { control, setValue } = useFormContext<V>();
  const category = useWatch({ control, name: "category" });
  const suggestions = categories.filter((c) => c !== category.trim());
  return (
    <Section title={copy.basics.title}>
      <FormTextField
        control={control}
        name="name"
        label={copy.basics.name}
        placeholder={copy.basics.namePlaceholder}
        autoComplete="off"
        testID="service-name"
      />
      <View style={styles.category}>
        <FormTextField
          control={control}
          name="category"
          label={`${copy.basics.category} (optional)`}
          hint={copy.basics.categoryHelp}
          autoComplete="off"
          testID="service-category"
        />
        {suggestions.length > 0 ? (
          <View style={styles.suggestions} accessibilityLabel="Categories that you already use">
            {suggestions.map((c) => (
              <Button
                key={c}
                size="sm"
                variant="secondary"
                label={c}
                accessibilityHint="Uses this category"
                onPress={() => setValue("category", c, { shouldDirty: true, shouldValidate: true })}
              />
            ))}
          </View>
        ) : null}
      </View>
      <FormTextField
        control={control}
        name="description"
        label={`${copy.basics.description} (optional)`}
        hint={copy.basics.descriptionHelp}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
        testID="service-description"
      />
      <FormColorField
        control={control}
        name="color"
        label={copy.basics.colour}
        swatches={SERVICE_COLORS}
        custom
        testID="service-color"
      />
    </Section>
  );
}

export function TimingSection({ serviceId }: { serviceId: string | null }) {
  const { v } = useVocabulary();
  const { control, setValue } = useFormContext<V>();
  const capacity = useWatch({ control, name: "capacity" });
  const group = capacity > 1;
  return (
    <Section title={copy.timing.title} description={copy.timing.body(v("customer"))}>
      <FieldRow>
        <FormNumberField
          control={control}
          name="durationMinutes"
          label={copy.timing.length}
          unit="min"
          unitLabel="minutes"
          testID="service-duration"
        />
        <FormNumberField
          control={control}
          name="bufferBeforeMinutes"
          label={copy.timing.gapBefore}
          unit="min"
          unitLabel="minutes"
          testID="service-buffer-before"
        />
        <FormNumberField
          control={control}
          name="bufferAfterMinutes"
          label={copy.timing.gapAfter}
          unit="min"
          unitLabel="minutes"
          testID="service-buffer-after"
        />
      </FieldRow>
      <FieldRow>
        <FormChoiceField
          control={control}
          name="slotIntervalMinutes"
          label={copy.timing.startEvery}
          options={intervalOptions}
          testID="service-interval"
        />
        <FormChoiceField
          control={control}
          name="minNoticeMinutes"
          label={copy.timing.notice}
          options={noticeOptions}
          testID="service-notice"
        />
      </FieldRow>
      <FormNumberField
        control={control}
        name="maxAdvanceDays"
        label={`${copy.timing.ahead} (optional)`}
        hint={copy.timing.aheadHelp}
        placeholder={copy.timing.aheadPlaceholder}
        unit={copy.timing.days}
        testID="service-max-advance"
      />
      <ReleaseNote serviceId={serviceId} />
      <Switch
        label={copy.timing.group}
        description={copy.timing.groupHelp}
        value={group}
        onValueChange={(on) => setValue("capacity", on ? 8 : 1, { shouldDirty: true, shouldValidate: true })}
        testID="service-group"
      />
      {group ? <SeatsField /> : null}
    </Section>
  );
}

/**
 * Seats per session: at least 2 while typing too, so emptying the field or typing the "1" of "12" doesn't end the
 * group session (capacity 1) and hide the field mid-edit.
 */
function SeatsField() {
  const { control } = useFormContext<V>();
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name: "capacity" });
  return (
    <NumberField
      ref={ref}
      label={copy.timing.places}
      value={value}
      onChange={(n) => onChange(Math.max(typeof n === "number" ? n : 2, 2))}
      onBlur={() => onBlur()}
      error={fieldState.error?.message}
      testID="service-capacity"
    />
  );
}

/** The active release schedules that decide when this service's days open (admins, existing services). */
function ReleaseNote({ serviceId }: { serviceId: string | null }) {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const enabled = perms.manageSettings && serviceId !== null;
  const schedules = useReleaseSchedules(business.id, { enabled });
  const groups = useCustomerGroups(business.id, { enabled });
  const covering = coveringSchedules(schedules.data, serviceId);
  if (covering.length === 0) return null;
  const locale = business.locale || DEFAULT_LOCALE;
  return (
    <Banner
      tone="neutral"
      icon={CalendarClock}
      title={settingsMenu.releaseSchedules.label}
      testID="service-release-note"
      action={
        <Button
          size="sm"
          variant="ghost"
          label={openingWords.settingsLink}
          onPress={() => router.push(`/dashboard/${business.slug}/settings/release-schedules` as Href)}
        />
      }
    >
      {covering
        .map((s) => `${s.name} (${whoLabel(s, groups.data ?? [])}): ${scheduleSummary(s, locale)}`)
        .join("\n")}
    </Banner>
  );
}

export function PricingSection() {
  const { business } = useBusinessContext();
  const { control } = useFormContext<V>();
  const mode = useWatch({ control, name: "paymentMode" });
  const hasOptions = useWatch({ control, name: "options" }).length > 0;
  const online = mode === "full" || mode === "deposit";
  return (
    <Section title={copy.price.title} description={copy.price.body}>
      <FormRadioGroup
        control={control}
        name="paymentMode"
        label={copy.price.how}
        testID="service-payment"
        options={[
          {
            value: "full",
            label: PAYMENT_MODE_LABEL.full,
            description: paymentChoices.full.help,
          },
          {
            value: "deposit",
            label: PAYMENT_MODE_LABEL.deposit,
            description: paymentChoices.deposit.help,
          },
          {
            value: "at_venue",
            label: PAYMENT_MODE_LABEL.at_venue,
            description: paymentChoices.inPerson.help,
          },
          { value: "free", label: PAYMENT_MODE_LABEL.free, description: paymentChoices.free.help },
        ]}
      />
      {mode !== "free" ? (
        <FieldRow>
          <FormMoneyField
            control={control}
            name="priceCents"
            label={copy.price.price}
            currency={business.currency}
            locale={business.locale}
            hint={hasOptions ? copy.price.priceHelp : undefined}
            testID="service-price"
          />
          {mode === "deposit" ? (
            <FormMoneyField
              control={control}
              name="depositCents"
              label={copy.price.deposit}
              currency={business.currency}
              locale={business.locale}
              testID="service-deposit"
            />
          ) : null}
        </FieldRow>
      ) : null}
      {online ? (
        <FormSwitch
          control={control}
          name="allowPayAtVenue"
          label={copy.price.inPerson}
          description={copy.price.inPersonHelp}
          testID="service-pay-at-venue"
        />
      ) : null}
      {online && !business.paymentsEnabled ? (
        <Banner
          tone="warning"
          testID="service-payments-warning"
          action={
            <Button
              size="sm"
              variant="secondary"
              label={copy.price.connect}
              onPress={() => router.push(`/dashboard/${business.slug}/settings/payments` as Href)}
            />
          }
        >
          {copy.price.notConnected}
        </Banner>
      ) : null}
    </Section>
  );
}

export function RulesSection() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const groups = useCustomerGroups(business.id);
  const { control, formState } = useFormContext<V>();
  const allowed = useWatch({ control, name: "allowedGroupIds" });
  const saved = (formState.defaultValues?.allowedGroupIds ?? []).filter((id): id is string => !!id);
  const shown = groupChoices(groups.data, allowed, saved);
  return (
    <Section title={copy.rules.title}>
      <FormSwitch
        control={control}
        name="requiresApproval"
        label={copy.rules.approve}
        description={copy.rules.approveHelp(v("bookings", { title: true }))}
        testID="service-approval"
      />
      <FormSwitch
        control={control}
        name="isPublic"
        label={copy.rules.show}
        description={copy.rules.showHelp}
        testID="service-public"
      />
      <FormSwitch
        control={control}
        name="isActive"
        label={copy.rules.on}
        description={copy.rules.onHelp}
        testID="service-active"
      />
      <FormSelect
        control={control}
        name="locationType"
        label={copy.rules.place}
        testID="service-location"
        options={[
          { value: "business", label: copy.rules.placeBusiness },
          { value: "customer", label: copy.rules.placeCustomer(v("customer")) },
          { value: "online", label: copy.rules.placeOnline },
        ]}
      />
      {shown.length > 0 ? (
        <FormChipGroup
          control={control}
          name="allowedGroupIds"
          label={copy.rules.who}
          testID="service-groups"
          chips={shown.map((g) => ({ value: g.id, label: groupChipLabel(g) }))}
          hint={allowed.length === 0 ? copy.rules.whoEveryone : "Only the groups that you choose."}
        />
      ) : null}
    </Section>
  );
}

/** The questions asked for this service (managed in Settings › Questions). */
export function QuestionsSection({ serviceId }: { serviceId: string }) {
  const { business } = useBusinessContext();
  const questions = useQuestions(business.id);
  const list = questionsFor(questions.data, serviceId);
  return (
    <Section
      title={copy.questions.title}
      description={copy.questions.body}
      testID="service-questions"
      footer={
        <Button
          size="sm"
          variant="secondary"
          label={copy.questions.manage}
          onPress={() => router.push(`/dashboard/${business.slug}/settings/questions` as Href)}
        />
      }
    >
      {list.length === 0 ? (
        <Text variant="callout" tone="subtle">
          {copy.questions.none}
        </Text>
      ) : (
        list.map((q) => (
          <View
            key={q.id}
            style={styles.question}
            accessible
            accessibilityLabel={[
              q.label,
              q.required ? copy.questions.required : null,
              q.sensitive ? sensitive.label : null,
              q.serviceId ? copy.questions.thisService : copy.questions.allServices,
            ]
              .filter(Boolean)
              .join(", ")}
          >
            <Text style={styles.questionLabel}>{q.label}</Text>
            {q.required ? <Badge label={copy.questions.required} /> : null}
            {q.sensitive ? <Badge label={sensitive.label} tone="warning" /> : null}
            <Text variant="footnote" tone="subtle">
              {q.serviceId ? copy.questions.thisService : copy.questions.allServices}
            </Text>
          </View>
        ))
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  category: { gap: space[2] },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  question: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space[2] },
  questionLabel: { flexShrink: 1 },
});
