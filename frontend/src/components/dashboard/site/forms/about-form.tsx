"use client";

import { useState } from "react";
import type { AboutContent, SiteSectionOf } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { sectionForms } from "@/lib/copy/website";
import { FormField } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { ImageField } from "../images/image-field";
import { TextField, useContentForm } from "./fields";
import { SectionForm } from "./section-form";

export function AboutForm({ section }: { section: SiteSectionOf<"about"> }) {
  const form = useContentForm(section);
  return (
    <SectionForm form={form}>
      <TextField<AboutContent> name="heading" label={sectionForms.heading} max={LIMITS.heading} />
      <TextField<AboutContent>
        name="body"
        label={sectionForms.text}
        max={LIMITS.aboutBody}
        multiline
        rows={6}
        help={sectionForms.about.textHelp}
      />
      <FormField<AboutContent, "highlights">
        name="highlights"
        label={sectionForms.about.highlights}
        optional
        help={sectionForms.about.highlightsHelp(LIMITS.highlights)}
      >
        {(field) => <LinesInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
      </FormField>
      <ImageField<AboutContent> name="image" label={sectionForms.image} />
    </SectionForm>
  );
}

/** A textarea editing a list of short lines (blank lines are ignored). */
function LinesInput({
  value,
  onChange,
  onBlur,
}: {
  value: string[];
  onChange: (lines: string[]) => void;
  onBlur: () => void;
}) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <Textarea
      rows={4}
      value={text}
      onBlur={onBlur}
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}
