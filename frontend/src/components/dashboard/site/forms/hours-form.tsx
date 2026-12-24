"use client";

import type { HoursContent, SiteSectionOf } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { sectionForms } from "@/lib/copy/website";
import { RichText } from "@/components/common/rich-text";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { TextField, ToggleField, useContentForm } from "./fields";
import { SectionForm } from "./section-form";

export function HoursForm({ section }: { section: SiteSectionOf<"hours"> }) {
  const form = useContentForm(section);
  const business = useCurrentBusiness();
  return (
    <SectionForm form={form}>
      <p className="text-sm text-muted-foreground">
        <RichText
          text={sectionForms.hours.source(
            dashboardHref(business.slug, "resources"),
            dashboardHref(business.slug, "settings/general"),
          )}
          linkClassName="font-medium text-brand hover:underline"
        />
      </p>
      <TextField<HoursContent> name="heading" label={sectionForms.heading} max={LIMITS.heading} />
      <TextField<HoursContent>
        name="note"
        label={sectionForms.hours.note}
        max={LIMITS.note}
        optional
        multiline
        rows={2}
        placeholder={sectionForms.hours.notePlaceholder}
      />
      <ToggleField<HoursContent> name="showAddress" label={sectionForms.hours.showAddress} />
      <ToggleField<HoursContent> name="showMapLink" label={sectionForms.hours.showMap} />
    </SectionForm>
  );
}
