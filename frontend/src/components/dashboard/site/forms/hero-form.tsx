"use client";

import type { HeroContent, HeroVariant, SiteSectionOf } from "@/lib/api/types";
import { LIMITS } from "@/lib/site/schema";
import { sectionForms } from "@/lib/copy/website";
import { FormField } from "@/components/ui/form";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ImageField } from "../images/image-field";
import { TextField, useContentForm } from "./fields";
import { SectionForm } from "./section-form";

const VARIANTS: { value: HeroVariant; label: string }[] = [
  { value: "split", label: sectionForms.hero.layouts.split },
  { value: "cover", label: sectionForms.hero.layouts.cover },
  { value: "minimal", label: sectionForms.hero.layouts.minimal },
];

export function HeroForm({ section }: { section: SiteSectionOf<"hero"> }) {
  const form = useContentForm(section);
  return (
    <SectionForm form={form}>
      <FormField<HeroContent, "variant">
        name="variant"
        label={sectionForms.hero.layout}
        help={sectionForms.hero.layoutHelp}
      >
        {(field) => (
          <SegmentedControl
            aria-label={sectionForms.hero.layoutLabel}
            value={field.value}
            onValueChange={field.onChange}
            options={VARIANTS}
          />
        )}
      </FormField>
      <TextField<HeroContent>
        name="eyebrow"
        label={sectionForms.hero.above}
        max={LIMITS.eyebrow}
        optional
        placeholder={sectionForms.hero.abovePlaceholder}
      />
      <TextField<HeroContent> name="headline" label={sectionForms.heading} max={LIMITS.headline} />
      <TextField<HeroContent>
        name="subheadline"
        label={sectionForms.intro}
        max={LIMITS.subheadline}
        optional
        multiline
      />
      <TextField<HeroContent>
        name="ctaLabel"
        label={sectionForms.hero.button}
        max={LIMITS.ctaLabel}
        optional
        placeholder={sectionForms.hero.buttonPlaceholder}
      />
      <ImageField<HeroContent> name="image" label={sectionForms.image} help={sectionForms.hero.imageHelp} />
    </SectionForm>
  );
}
