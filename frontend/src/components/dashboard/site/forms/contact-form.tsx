"use client";

import type { ContactContent, SiteSectionOf } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { sectionForms } from "@/lib/copy/website";
import { RichText } from "@/components/common/rich-text";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { TextField, ToggleField, useContentForm } from "./fields";
import { SectionForm } from "./section-form";

export function ContactForm({ section }: { section: SiteSectionOf<"contact"> }) {
  const form = useContentForm(section);
  const business = useCurrentBusiness();
  return (
    <SectionForm form={form}>
      <p className="text-sm text-muted-foreground">
        <RichText
          text={sectionForms.contact.source(dashboardHref(business.slug, "settings/general"))}
          linkClassName="font-medium text-brand hover:underline"
        />
      </p>
      <TextField<ContactContent> name="heading" label={sectionForms.heading} max={LIMITS.heading} />
      <TextField<ContactContent>
        name="body"
        label={sectionForms.text}
        max={LIMITS.contactBody}
        optional
        multiline
        rows={2}
      />
      <ToggleField<ContactContent> name="showPhone" label={sectionForms.contact.showPhone} />
      <ToggleField<ContactContent> name="showEmail" label={sectionForms.contact.showEmail} />
      <ToggleField<ContactContent> name="showAddress" label={sectionForms.contact.showAddress} />
    </SectionForm>
  );
}
