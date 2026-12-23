import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { brandingSettings as copy } from "@shared/copy/settings";
import { useUpdateBusiness } from "@shared/api/hooks/use-business";
import { useBusinessContext } from "@shared/business/business-context";
import { flattenFieldErrors } from "@shared/settings/api-fields";
import {
  brandingSchema,
  brandingValuesToUpdate,
  businessToBrandingValues,
  type BrandingValues as V,
} from "@shared/settings/branding-form";
import { SITE_THEME_KEYS, SITE_THEMES } from "@shared/site/themes";
import { BRAND_SWATCHES } from "@shared/theme/color";
import { Section } from "~/ui";
import {
  applyApiErrors,
  FormColorField,
  FormRadioGroup,
  FormRootError,
  FormTextField,
  HeaderButton,
  SaveBar,
  useSaveFeedback,
  useUnsavedChangesGuard,
} from "~/ui/form";
import { space } from "~/ui/tokens";
import { SettingsPage } from "../SettingsPage";
import { ImageField } from "./ImageField";
import { BrandingPreview } from "./Preview";

const WORDS = [
  ["booking", copy.words.one(copy.words.booking)],
  ["bookings", copy.words.many(copy.words.booking)],
  ["customer", copy.words.one(copy.words.customer)],
  ["customers", copy.words.many(copy.words.customer)],
  ["resource", copy.words.one(copy.words.resource)],
  ["resources", copy.words.many(copy.words.resource)],
] as const;

/**
 * Settings › Branding (the website's BrandingSettings): a live preview, the brand colour, logo and cover (uploaded
 * from the photo library or by address), the booking page style (without a site) and the words people see.
 */
export function BrandingSettings() {
  const { business } = useBusinessContext();
  const update = useUpdateBusiness(business.id);
  const feedback = useSaveFeedback();
  const form = useForm<V>({
    resolver: zodResolver(brandingSchema),
    defaultValues: businessToBrandingValues(business),
  });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChangesGuard(isDirty);

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await update.mutateAsync(brandingValuesToUpdate(values));
      form.reset(businessToBrandingValues(saved));
      feedback.saved("Branding saved");
    } catch (err) {
      applyApiErrors(form, flattenFieldErrors(err, ["branding", "vocabulary"]));
    }
  });

  return (
    <SettingsPage
      segment="branding"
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
      <Section title={copy.preview.title} description={copy.preview.body}>
        <BrandingPreview control={form.control} />
      </Section>

      <Section title={copy.look.title} description={`${copy.look.colourHelp} ${copy.look.body}`}>
        <FormColorField
          control={form.control}
          name="primaryColor"
          label={copy.look.colour}
          testID="branding-color"
          swatches={BRAND_SWATCHES}
          custom
        />
        <ImageField
          control={form.control}
          name="logoUrl"
          businessId={business.id}
          label={copy.look.logo}
          help="A square picture works best. Choose one from your photos, or paste its web address."
          shape="square"
          testID="branding-logo"
        />
        <ImageField
          control={form.control}
          name="coverImageUrl"
          businessId={business.id}
          label={copy.look.cover}
          help={business.sitesEnabled ? copy.look.coverHelpWithSite : copy.look.coverHelp}
          shape="wide"
          testID="branding-cover"
        />
      </Section>

      {/* With a site, the booking pages wear the site's theme (chosen in the site editor) instead. */}
      {business.sitesEnabled ? null : (
        <Section title={copy.style.title} description={copy.style.body}>
          <FormRadioGroup
            control={form.control}
            name="portalStyle"
            label="Style"
            hideLabel
            testID="branding-style"
            options={SITE_THEME_KEYS.map((key) => ({
              value: key,
              label: SITE_THEMES[key].name,
              description: SITE_THEMES[key].description,
            }))}
          />
        </Section>
      )}

      <Section title={copy.words.title} description={copy.words.body}>
        <View style={styles.words}>
          {WORDS.map(([key, label]) => (
            <FormTextField
              key={key}
              control={form.control}
              name={key}
              label={label}
              testID={`branding-word-${key}`}
              autoCorrect={false}
              autoComplete="off"
            />
          ))}
        </View>
      </Section>

      <FormRootError control={form.control} />
      <SaveBar
        dirty={isDirty}
        saving={isSubmitting}
        onSave={() => void submit()}
        onDiscard={() => form.reset(businessToBrandingValues(business))}
      />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({ words: { gap: space[4] } });
