"use client";

import type { FaqContent, SiteSectionOf } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { sectionForms } from "@/lib/copy/website";
import { TextField, useContentForm } from "./fields";
import { ListField } from "./list-field";
import { SectionForm } from "./section-form";

export function FaqForm({ section }: { section: SiteSectionOf<"faq"> }) {
  const form = useContentForm(section);
  return (
    <SectionForm form={form}>
      <TextField<FaqContent> name="heading" label={sectionForms.heading} max={LIMITS.heading} />
      <ListField<FaqContent, "items">
        name="items"
        label={sectionForms.questions.title}
        itemLabel={sectionForms.questions.item}
        max={LIMITS.faqItems}
        newItem={() => ({ question: "", answer: "" })}
        renderItem={(i) => (
          <>
            <TextField<FaqContent>
              name={`items.${i}.question`}
              label={sectionForms.questions.question}
              max={LIMITS.question}
            />
            <TextField<FaqContent>
              name={`items.${i}.answer`}
              label={sectionForms.questions.answer}
              max={LIMITS.answer}
              multiline
              rows={3}
            />
          </>
        )}
      />
    </SectionForm>
  );
}
