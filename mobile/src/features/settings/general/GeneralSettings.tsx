import { zodResolver } from "@hookform/resolvers/zod";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Check, CircleAlert } from "lucide-react-native";
import { generalSettings as copy } from "@shared/copy/settings";
import { useDeleteBusiness, useUpdateBusiness } from "@shared/api/hooks/use-business";
import { useSlugAvailability } from "@shared/api/hooks/use-onboarding";
import { useBusinessContext, usePermissions } from "@shared/business/business-context";
import { COMMON_TIME_ZONES, isValidTimeZone, supportedTimeZones, timeZoneOptions } from "@shared/format";
import { useDebouncedValue } from "@shared/hooks/use-debounced-value";
import { flattenFieldErrors } from "@shared/settings/api-fields";
import {
  businessToGeneralValues,
  deleteBusinessDescription,
  generalSettingsSchema,
  generalValuesToUpdate,
  SLUG_PATTERN,
  type GeneralSettingsValues as V,
} from "@shared/settings/general-form";
import { useVocabulary } from "@shared/vocabulary";
import { env } from "~/config/env";
import { Button, Icon, Section, Text, useTheme } from "~/ui";
import {
  applyApiErrors,
  confirmAction,
  FormRootError,
  FormSearchSelect,
  FormSelect,
  FormSwitch,
  FormTextField,
  HeaderButton,
  SaveBar,
  useSaveFeedback,
  useUnsavedChangesGuard,
} from "~/ui/form";
import { space } from "~/ui/tokens";
import { CURRENCIES, LOCALES } from "../options";
import { SettingsPage } from "../SettingsPage";

/** Settings › General (the website's GeneralSettings): name, booking page address, region, contact, deleting. */
export function GeneralSettings() {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const { v } = useVocabulary();
  const update = useUpdateBusiness(business.id);
  const remove = useDeleteBusiness(business.id);
  const feedback = useSaveFeedback();
  const form = useForm<V>({
    resolver: zodResolver(generalSettingsSchema),
    defaultValues: businessToGeneralValues(business),
  });
  const { isDirty, isSubmitting } = form.formState;
  const { leave } = useUnsavedChangesGuard(isDirty);
  const slug = useWatch({ control: form.control, name: "slug" });
  const debounced = useDebouncedValue(slug.trim(), 350);
  const checkSlug = debounced !== business.slug && SLUG_PATTERN.test(debounced) && debounced.length >= 3;
  const availability = useSlugAvailability(checkSlug ? debounced : "");
  const taken = checkSlug && availability.data?.available === false;
  const [zones] = useState(() =>
    timeZoneOptions([business.timezone, ...COMMON_TIME_ZONES, ...supportedTimeZones()]),
  );

  const submit = form.handleSubmit(async (values) => {
    if (taken) {
      form.setError("slug", { message: copy.errors.addressTaken });
      return;
    }
    try {
      const saved = await update.mutateAsync(generalValuesToUpdate(values));
      form.reset(businessToGeneralValues(saved));
      feedback.saved(copy.saved);
      if (saved.slug !== business.slug) {
        leave(() => router.replace(`/dashboard/${saved.slug}/settings/general` as Href));
      }
    } catch (err) {
      applyApiErrors(form, flattenFieldErrors(err, ["address"]));
    }
  });

  const deleteBusiness = async () => {
    const ok = await confirmAction({
      title: copy.remove.confirmTitle(business.name),
      message: copy.remove.confirmBody(v("customers"), v("bookings")),
      confirmLabel: copy.remove.confirm,
      destructive: true,
    });
    if (!ok) return;
    try {
      await remove.mutateAsync();
      feedback.saved(copy.remove.done);
      leave(() => router.replace("/dashboard"));
    } catch (err) {
      feedback.failed(err);
    }
  };

  const host = (env.webUrl || "https://bookanything.ie").replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <SettingsPage
      segment="general"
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
      <Section title={copy.details.title}>
        <FormTextField
          control={form.control}
          name="name"
          label={copy.details.name}
          testID="general-name"
          autoComplete="organization"
          textContentType="organizationName"
        />
        <View style={styles.slug}>
          <FormTextField
            control={form.control}
            name="slug"
            label={copy.details.address}
            testID="general-slug"
            autoCapitalize="none"
            autoCorrect={false}
            transform={(text) => text.toLowerCase().replace(/\s+/g, "-")}
            hint={
              slug !== business.slug
                ? `${host}/${slug}. ${copy.details.addressChanged}`
                : `${host}/${slug}. ${copy.details.addressHelp}`
            }
          />
          <SlugStatus
            checking={checkSlug && availability.isFetching}
            available={checkSlug ? availability.data?.available : undefined}
          />
        </View>
        {taken ? (
          <View style={styles.taken}>
            <Text variant="footnote" tone="danger">
              {copy.details.takenShort}
            </Text>
            {availability.data?.suggestion ? (
              <Button
                size="sm"
                variant="ghost"
                label={copy.details.useInstead(availability.data.suggestion)}
                onPress={() =>
                  form.setValue("slug", availability.data!.suggestion!, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            ) : null}
          </View>
        ) : null}
        <FormTextField
          control={form.control}
          name="description"
          label={`${copy.details.about} (optional)`}
          hint={copy.details.aboutHelp}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
        <FormSwitch
          control={form.control}
          name="published"
          label={copy.details.page}
          testID="general-published"
          description="Anyone with the link can book. When this is off, only your team can see it."
        />
      </Section>

      <Section title={copy.region.title} description="Your calendar and emails use this time zone.">
        <FormSearchSelect
          control={form.control}
          name="timezone"
          label={copy.region.timezone}
          testID="general-timezone"
          options={zones}
          searchPlaceholder={copy.region.timezoneSearch}
          custom={(query) =>
            isValidTimeZone(query)
              ? { value: query, label: query.replace(/_/g, " "), hint: "Use this time zone" }
              : null
          }
        />
        <FormSelect
          control={form.control}
          name="currency"
          label={copy.region.currency}
          options={CURRENCIES.map((c) => ({ value: c, label: c }))}
        />
        <Text variant="footnote" tone="subtle">
          {copy.region.currencyHelp}
        </Text>
        <FormSelect control={form.control} name="locale" label={copy.region.format} options={LOCALES} />
      </Section>

      <Section title={copy.contact.title} description={copy.contact.body}>
        <FormTextField
          control={form.control}
          name="contactEmail"
          label={`${copy.contact.email} (optional)`}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="emailAddress"
        />
        <FormTextField
          control={form.control}
          name="contactPhone"
          label={`${copy.contact.phone} (optional)`}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
        />
        <FormTextField
          control={form.control}
          name="websiteUrl"
          label={`${copy.contact.website} (optional)`}
          placeholder="https://"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="URL"
        />
        <FormTextField
          control={form.control}
          name="line1"
          label={`${copy.contact.line1} (optional)`}
          textContentType="streetAddressLine1"
        />
        <FormTextField
          control={form.control}
          name="line2"
          label={`${copy.contact.line2} (optional)`}
          textContentType="streetAddressLine2"
        />
        <FormTextField
          control={form.control}
          name="city"
          label={`${copy.contact.city} (optional)`}
          textContentType="addressCity"
        />
        <FormTextField
          control={form.control}
          name="postcode"
          label={`${copy.contact.postcode} (optional)`}
          textContentType="postalCode"
          autoCapitalize="characters"
        />
      </Section>

      <FormRootError control={form.control} />
      <SaveBar
        dirty={isDirty}
        saving={isSubmitting}
        onSave={() => void submit()}
        onDiscard={() => form.reset(businessToGeneralValues(business))}
      />

      {perms.deleteBusiness ? (
        <Section
          title={copy.remove.title}
          description={deleteBusinessDescription({ customers: v("customers"), bookings: v("bookings") })}
        >
          <Button
            testID="general-delete"
            variant="destructive"
            label={copy.remove.buttonAloud(business.name)}
            loading={remove.isPending}
            onPress={() => void deleteBusiness()}
          />
        </Section>
      ) : null}
    </SettingsPage>
  );
}

/** Whether the typed address is free (announced politely); nothing while it's the current one. */
function SlugStatus({ checking, available }: { checking: boolean; available: boolean | undefined }) {
  const { colors } = useTheme();
  if (checking) {
    return (
      <View style={styles.status} accessibilityLiveRegion="polite" accessibilityLabel={copy.details.checking}>
        <ActivityIndicator size="small" color={colors.mutedForeground} />
      </View>
    );
  }
  if (available === undefined) return null;
  return (
    <View
      style={styles.status}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={available ? copy.details.free : copy.details.taken}
      testID={available ? "slug-available" : "slug-taken"}
    >
      <Icon icon={available ? Check : CircleAlert} size={18} color={available ? "success" : "danger"} />
      <Text variant="footnote" tone={available ? "success" : "danger"}>
        {available ? "Not taken" : "Taken"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slug: { gap: space[1] },
  status: { flexDirection: "row", alignItems: "center", gap: space[1] },
  taken: { flexDirection: "row", alignItems: "center", gap: space[2], flexWrap: "wrap" },
});
