"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, ImageIcon } from "lucide-react";
import { useUpdateBusiness } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { brandingSettings as copy } from "@/lib/copy/settings";
import { flattenFieldErrors } from "@/lib/settings/api-fields";
import {
  brandingSchema,
  brandingValuesToUpdate,
  businessToBrandingValues,
  type BrandingValues,
} from "@/lib/settings/branding-form";
import { HEX_COLOR } from "@/lib/theme/color";
import { BusinessThemeProvider } from "@/lib/theme/business-theme";
import { vocab } from "@/lib/vocabulary";
import { BusinessTile } from "@/components/shells/business-tile";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { applyApiErrors, Form, FormField, FormRootError } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ImageUploadDropzone } from "@/components/dashboard/image-upload";
import { PortalStylePicker } from "@/components/booking/portal-style-picker";
import { SiteScope } from "@/components/site/site-scope";
import {
  SaveBar,
  SettingFormRow,
  SettingGroup,
  SettingRow,
  SettingsHeader,
  settingsStack,
} from "./settings-common";

type V = BrandingValues;
const toValues = businessToBrandingValues;

/** The words a business can change: what a row asks about, with the one and the many side by side. */
const WORDING = [
  { label: copy.words.booking, one: "booking", many: "bookings" },
  { label: copy.words.customer, one: "customer", many: "customers" },
  { label: copy.words.resource, one: "resource", many: "resources" },
] as const;

export function BrandingSettings() {
  const business = useCurrentBusiness();
  const update = useUpdateBusiness(business.id);
  const form = useForm<V>({ resolver: zodResolver(brandingSchema), defaultValues: toValues(business) });

  return (
    <>
      <SettingsHeader segment="branding" />
      <Form
        form={form}
        className={settingsStack}
        onSubmit={async (v) => {
          try {
            const saved = await update.mutateAsync(brandingValuesToUpdate(v));
            form.reset(toValues(saved));
          } catch (err) {
            applyApiErrors(form, flattenFieldErrors(err, ["branding", "vocabulary"]));
          }
        }}
      >
        <SettingGroup title={copy.preview.title} description={copy.preview.body}>
          <Preview />
        </SettingGroup>
        <SettingGroup title={copy.look.title} description={copy.look.body}>
          <SettingFormRow<V, "primaryColor">
            name="primaryColor"
            stacked
            label={copy.look.colour}
            help={copy.look.colourHelp}
          >
            {(field) => <ColorPicker value={field.value} onValueChange={field.onChange} />}
          </SettingFormRow>
          <SettingFormRow<V, "logoUrl"> name="logoUrl" label={copy.look.logo} help={copy.look.logoHelp}>
            {(field) => (
              <div className="flex flex-col gap-2">
                <ImageUploadDropzone
                  compact
                  label={copy.look.logoUpload}
                  businessId={business.id}
                  onUploaded={(u) => field.onChange(u.url)}
                />
                <Input
                  {...field}
                  type="url"
                  placeholder={copy.look.logoPlaceholder}
                  leading={<ImageIcon />}
                  aria-label={copy.look.logoAddress}
                />
              </div>
            )}
          </SettingFormRow>
          <SettingFormRow<V, "coverImageUrl">
            name="coverImageUrl"
            label={copy.look.cover}
            help={business.sitesEnabled ? copy.look.coverHelpWithSite : copy.look.coverHelp}
          >
            {(field) => (
              <div className="flex flex-col gap-2">
                <ImageUploadDropzone
                  compact
                  label={copy.look.coverUpload}
                  businessId={business.id}
                  onUploaded={(u) => field.onChange(u.url)}
                />
                <Input
                  {...field}
                  type="url"
                  placeholder={copy.look.coverPlaceholder}
                  leading={<ImageIcon />}
                  aria-label={copy.look.coverAddress}
                />
              </div>
            )}
          </SettingFormRow>
        </SettingGroup>
        {/* With a site, the booking pages wear the site's theme (chosen in the site editor) instead. */}
        {!business.sitesEnabled && (
          <SettingGroup title={copy.style.title} description={copy.style.body}>
            <StyleField />
          </SettingGroup>
        )}
        <SettingGroup title={copy.words.title} description={copy.words.body}>
          {WORDING.map(({ label, one, many }) => (
            <SettingRow key={one} label={label}>
              <div className="grid grid-cols-2 gap-2">
                <FormField<V, typeof one> name={one}>
                  {(field) => <Input {...field} autoComplete="off" aria-label={copy.words.one(label)} />}
                </FormField>
                <FormField<V, typeof many> name={many}>
                  {(field) => <Input {...field} autoComplete="off" aria-label={copy.words.many(label)} />}
                </FormField>
              </div>
            </SettingRow>
          ))}
        </SettingGroup>
        <FormRootError />
        <SaveBar dirty={form.formState.isDirty} onDiscard={() => form.reset(toValues(business))} />
      </Form>
    </>
  );
}

function StyleField() {
  const business = useCurrentBusiness();
  const color = useWatch<V, "primaryColor">({ name: "primaryColor" });
  return (
    <SettingFormRow<V, "portalStyle"> name="portalStyle" stacked>
      {(field) => (
        <PortalStylePicker
          value={field.value}
          onChange={field.onChange}
          primaryColor={HEX_COLOR.test(color) ? color : business.branding.primaryColor}
          businessName={business.name}
        />
      )}
    </SettingFormRow>
  );
}

/** The preview in the (unsaved) style and colour; with a site, the colour only (the site's theme is set elsewhere). */
function PreviewTheme({
  style,
  color,
  children,
}: {
  style: V["portalStyle"] | null;
  color: string;
  children: React.ReactNode;
}) {
  const className = "bg-background";
  if (!style) {
    return (
      <BusinessThemeProvider primaryColor={color} className={className}>
        {children}
      </BusinessThemeProvider>
    );
  }
  return (
    <SiteScope theme={style} palette={{ primaryColor: color, accent: null }} className={className}>
      {children}
    </SiteScope>
  );
}

/** Mini public header + a sample service, themed by the (unsaved) colour and style. */
function Preview() {
  const business = useCurrentBusiness();
  const v = useWatch<V>() as V;
  const color = HEX_COLOR.test(v.primaryColor) ? v.primaryColor : business.branding.primaryColor;
  const noun = vocab(v, "booking");
  const isImageUrl = (url: string | undefined) => !!url && /^https?:\/\//.test(url);
  const cover = isImageUrl(v.coverImageUrl) ? v.coverImageUrl : null;
  const logo = isImageUrl(v.logoUrl) ? v.logoUrl : null;
  return (
    <div role="group" aria-label={copy.preview.label}>
      <PreviewTheme style={business.sitesEnabled ? null : v.portalStyle} color={color}>
        <div className="flex h-14 items-center gap-3 border-b border-border/70 px-4">
          <BusinessTile name={business.name} logoUrl={logo} color={color} size="lg" className="size-8" />
          <span className="truncate text-sm font-semibold tracking-tight">{business.name}</span>
          <span className="ml-auto text-xs text-muted-foreground">
            {copy.preview.myBookings(vocab(v, "bookings"))}
          </span>
        </div>
        {cover && (
          <div className="px-4 pt-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary user-supplied URL */}
            <img src={cover} alt="" className="aspect-[3/1] w-full rounded-lg bg-muted object-cover" />
          </div>
        )}
        <div className="flex flex-col gap-3 p-4">
          <p className="site-heading text-base font-semibold tracking-tight">
            {/* The default wording has no noun to book: nobody says "Book a booking". */}
            {noun === "booking" ? copy.preview.bookOnline : copy.preview.bookOne(noun)}
          </p>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-border bg-brand-soft/60 px-3 py-2.5">
            <span className="flex items-center gap-2 text-sm font-medium">
              <CalendarDays className="size-4 text-brand" /> {copy.preview.service}
            </span>
            <span className="text-xs text-muted-foreground">{copy.preview.length}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["09:00", "09:45", "10:30", "11:15"].map((t, i) => (
              <span
                key={t}
                className={
                  i === 1
                    ? "tnum rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
                    : "tnum rounded-md border border-border px-2.5 py-1 text-xs"
                }
              >
                {t}
              </span>
            ))}
          </div>
          <Button variant="primary" size="sm" tabIndex={-1} className="pointer-events-none self-start">
            {copy.preview.next}
          </Button>
        </div>
      </PreviewTheme>
    </div>
  );
}
