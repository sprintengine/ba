"use client";

import { ShieldCheck } from "lucide-react";
import type { SiteSectionOf, TestimonialsContent } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { sectionForms } from "@/lib/copy/website";
import { TextField, useContentForm } from "./fields";
import { ListField } from "./list-field";
import { SectionForm } from "./section-form";

export function TestimonialsForm({ section }: { section: SiteSectionOf<"testimonials"> }) {
  const form = useContentForm(section);
  return (
    <SectionForm form={form}>
      <p className="flex items-start gap-2 rounded-lg bg-info-soft px-3 py-2.5 text-sm text-info-soft-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        {sectionForms.reviews.warning}
      </p>
      <TextField<TestimonialsContent> name="heading" label={sectionForms.heading} max={LIMITS.heading} />
      <ListField<TestimonialsContent, "items">
        name="items"
        label={sectionForms.reviews.title}
        itemLabel={sectionForms.reviews.item}
        max={LIMITS.testimonials}
        newItem={() => ({ quote: "", author: "", detail: null })}
        empty={<p className="text-sm text-muted-foreground">{sectionForms.reviews.empty}</p>}
        renderItem={(i) => (
          <>
            <TextField<TestimonialsContent>
              name={`items.${i}.quote`}
              label={sectionForms.reviews.quote}
              max={LIMITS.quote}
              multiline
              rows={2}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField<TestimonialsContent>
                name={`items.${i}.author`}
                label={sectionForms.reviews.name}
                max={LIMITS.author}
              />
              <TextField<TestimonialsContent>
                name={`items.${i}.detail`}
                label={sectionForms.reviews.detail}
                max={LIMITS.detail}
                optional
                placeholder={sectionForms.reviews.detailPlaceholder}
              />
            </div>
          </>
        )}
      />
    </SectionForm>
  );
}
