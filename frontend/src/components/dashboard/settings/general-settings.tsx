"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, CircleAlert, Globe } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useDeleteBusiness, useSlugAvailability, useUpdateBusiness } from "@/lib/api/hooks";
import { useBusinessContext, usePermissions } from "@/lib/business/business-context";
import { generalSettings as copy } from "@/lib/copy/settings";
import { supportedTimeZones, timeZoneOptions } from "@/lib/format";
import {
  businessToGeneralValues,
  deleteBusinessDescription,
  generalSettingsSchema,
  generalValuesToUpdate,
  SLUG_PATTERN,
  type GeneralSettingsValues as V,
} from "@/lib/settings/general-form";
import { flattenFieldErrors } from "@/lib/settings/api-fields";
import { useVocabulary } from "@/lib/vocabulary";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { applyApiErrors, Form, FormField, FormRootError } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  CURRENCIES,
  LOCALES,
  SaveBar,
  SettingFormRow,
  SettingGroup,
  SettingRow,
  SettingsHeader,
  settingsStack,
} from "./settings-common";

/**
 * The booking page address's availability, announced politely. Always rendered (even when empty): an Input whose
 * `trailing` appears and disappears re-mounts its <input>, which would drop the focus while someone is typing.
 */
function SlugStatus({ checking, available }: { checking: boolean; available: boolean | undefined }) {
  return (
    <span role="status" className="flex items-center">
      {checking ? (
        <Spinner role="img" label={copy.details.checking} />
      ) : available === true ? (
        <Check role="img" className="text-success" aria-label={copy.details.free} />
      ) : available === false ? (
        <CircleAlert role="img" className="text-danger" aria-label={copy.details.taken} />
      ) : null}
    </span>
  );
}

export function GeneralSettings() {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const router = useRouter();
  const update = useUpdateBusiness(business.id);
  const remove = useDeleteBusiness(business.id);
  const { v } = useVocabulary();
  const form = useForm<V>({
    resolver: zodResolver(generalSettingsSchema),
    defaultValues: businessToGeneralValues(business),
  });
  const slug = useWatch({ control: form.control, name: "slug" });
  const published = useWatch({ control: form.control, name: "published" });
  const debouncedSlug = useDebouncedValue(slug.trim(), 350);
  const checkSlug =
    debouncedSlug !== business.slug && SLUG_PATTERN.test(debouncedSlug) && debouncedSlug.length >= 3;
  const availability = useSlugAvailability(checkSlug ? debouncedSlug : "");
  const zones = useMemo(() => timeZoneOptions(supportedTimeZones()), []);
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/^https?:\/\//, "").replace(/\/$/, "") || "bookanything.ie";

  const submit = async (v: V) => {
    if (checkSlug && availability.data && !availability.data.available) {
      form.setError("slug", { message: copy.errors.addressTaken });
      return;
    }
    const input = generalValuesToUpdate(v);
    try {
      const saved = await update.mutateAsync(input);
      form.reset(businessToGeneralValues(saved));
      // The save bar says it's saved, unless the page is about to move to the new address.
      if (saved.slug !== business.slug) {
        toast.success(copy.saved);
        router.replace(`/dashboard/${saved.slug}/settings/general`);
      }
    } catch (err) {
      applyApiErrors(form, flattenFieldErrors(err, ["address"]));
    }
  };

  return (
    <>
      <SettingsHeader segment="general" />
      <Form form={form} onSubmit={submit} className={settingsStack}>
        <SettingGroup title={copy.details.title}>
          <SettingFormRow<V, "name"> name="name" label={copy.details.name} required>
            {(field) => <Input {...field} />}
          </SettingFormRow>
          <SettingFormRow<V, "slug">
            name="slug"
            label={copy.details.address}
            help={slug !== business.slug ? copy.details.addressChanged : copy.details.addressHelp}
          >
            {(field) => (
              <>
                <div className="flex">
                  {/* A long host shouldn't squeeze out the part people actually edit, so it gives way. */}
                  <span
                    title={`${origin}/`}
                    className="inline-flex max-w-[45%] min-w-0 items-center rounded-l-lg border border-r-0 border-border-strong bg-muted px-3 text-sm text-muted-foreground"
                  >
                    <span className="truncate">{origin}/</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <Input
                      {...field}
                      className="rounded-l-none"
                      onChange={(e) => field.onChange(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                      trailing={
                        <SlugStatus
                          checking={checkSlug && availability.isFetching}
                          available={checkSlug ? availability.data?.available : undefined}
                        />
                      }
                    />
                  </div>
                </div>
                {checkSlug && availability.data && !availability.data.available && (
                  <p className="text-xs text-danger-soft-foreground">
                    {copy.details.takenShort}{" "}
                    {availability.data.suggestion && (
                      <button
                        type="button"
                        className="font-medium underline underline-offset-2"
                        onClick={() =>
                          form.setValue("slug", availability.data.suggestion!, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                      >
                        {copy.details.useInstead(availability.data.suggestion)}
                      </button>
                    )}
                  </p>
                )}
              </>
            )}
          </SettingFormRow>
          <SettingFormRow<V, "published">
            name="published"
            fit
            label={copy.details.page}
            help={published ? copy.details.pageOnHelp : copy.details.pageOffHelp}
          >
            {(field) => (
              <div className="flex items-center gap-2.5">
                <Badge tone={published ? "success" : "neutral"} dot>
                  {published ? copy.details.pageOn : copy.details.pageOff}
                </Badge>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </div>
            )}
          </SettingFormRow>
          <SettingFormRow<V, "description">
            name="description"
            stacked
            label={copy.details.about}
            help={copy.details.aboutHelp}
          >
            {(field) => <Textarea {...field} rows={3} />}
          </SettingFormRow>
        </SettingGroup>

        <SettingGroup title={copy.region.title}>
          <SettingFormRow<V, "timezone">
            name="timezone"
            label={copy.region.timezone}
            help={copy.region.timezoneHelp}
          >
            {(field) => (
              <Combobox
                options={zones}
                value={field.value}
                onValueChange={(v) => v && field.onChange(v)}
                searchPlaceholder={copy.region.timezoneSearch}
              />
            )}
          </SettingFormRow>
          <SettingFormRow<V, "currency">
            name="currency"
            label={copy.region.currency}
            help={copy.region.currencyHelp}
          >
            {(field) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger ref={field.ref}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </SettingFormRow>
          <SettingFormRow<V, "locale"> name="locale" label={copy.region.format}>
            {(field) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger ref={field.ref}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LOCALES.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </SettingFormRow>
        </SettingGroup>

        <SettingGroup title={copy.contact.title} description={copy.contact.body}>
          <SettingFormRow<V, "contactEmail"> name="contactEmail" label={copy.contact.email}>
            {(field) => <Input {...field} type="email" />}
          </SettingFormRow>
          <SettingFormRow<V, "contactPhone"> name="contactPhone" label={copy.contact.phone}>
            {(field) => <Input {...field} type="tel" />}
          </SettingFormRow>
          <SettingFormRow<V, "websiteUrl"> name="websiteUrl" label={copy.contact.website}>
            {(field) => (
              <Input
                {...field}
                type="url"
                leading={<Globe />}
                placeholder={copy.contact.websitePlaceholder}
              />
            )}
          </SettingFormRow>
          <SettingRow label={copy.contact.address} labelId="settings-address">
            <div role="group" aria-labelledby="settings-address" className="grid grid-cols-2 gap-2">
              <FormField<V, "line1"> name="line1" className="col-span-2">
                {(field) => (
                  <Input {...field} aria-label={copy.contact.line1} placeholder={copy.contact.line1} />
                )}
              </FormField>
              <FormField<V, "line2"> name="line2" className="col-span-2">
                {(field) => (
                  <Input {...field} aria-label={copy.contact.line2} placeholder={copy.contact.line2} />
                )}
              </FormField>
              <FormField<V, "city"> name="city">
                {(field) => (
                  <Input {...field} aria-label={copy.contact.city} placeholder={copy.contact.city} />
                )}
              </FormField>
              <FormField<V, "postcode"> name="postcode">
                {(field) => (
                  <Input
                    {...field}
                    aria-label={copy.contact.postcode}
                    placeholder={copy.contact.postcodePlaceholder}
                  />
                )}
              </FormField>
            </div>
          </SettingRow>
        </SettingGroup>

        <FormRootError />
        <SaveBar
          dirty={form.formState.isDirty}
          onDiscard={() => form.reset(businessToGeneralValues(business))}
        />
      </Form>

      {perms.deleteBusiness && (
        <SettingGroup title={copy.remove.title} className="mt-8">
          <SettingRow
            danger
            action
            label={copy.remove.label}
            help={deleteBusinessDescription({ customers: v("customers"), bookings: v("bookings") })}
          >
            <ConfirmDialog
              trigger={
                <Button variant="danger-soft" aria-label={copy.remove.buttonAloud(business.name)}>
                  {copy.remove.button}
                </Button>
              }
              title={copy.remove.confirmTitle(business.name)}
              description={copy.remove.confirmBody(v("customers"), v("bookings"))}
              confirmLabel={copy.remove.confirm}
              destructive
              onConfirm={async () => {
                try {
                  await remove.mutateAsync();
                  toast.success(copy.remove.done);
                  router.replace("/dashboard");
                } catch (err) {
                  toast.error(errorMessage(err));
                }
              }}
            />
          </SettingRow>
        </SettingGroup>
      )}
    </>
  );
}
