"use client";

import { serviceForm } from "@/lib/copy/services";
import { SERVICE_COLORS, type ServiceFormValues as V } from "@/lib/services/service-form";
import { Input } from "@/components/ui/input";
import { SwatchGroup } from "@/components/ui/swatch-group";
import { Textarea } from "@/components/ui/textarea";
import { SettingFormRow } from "../../settings/setting-rows";
import { Section } from "./section";

const copy = serviceForm.basics;

export function BasicsSection({ categories }: { categories: string[] }) {
  return (
    <Section title={copy.title} rows>
      <SettingFormRow<V, "name"> name="name" label={copy.name} required>
        {(field) => <Input {...field} placeholder={copy.namePlaceholder} autoComplete="off" />}
      </SettingFormRow>
      <SettingFormRow<V, "category"> name="category" label={copy.category} optional help={copy.categoryHelp}>
        {(field) => (
          <>
            <Input
              {...field}
              list="service-categories"
              autoComplete="off"
              className="[&::-webkit-calendar-picker-indicator]:opacity-0"
            />
            <datalist id="service-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </>
        )}
      </SettingFormRow>
      <SettingFormRow<V, "description">
        stacked
        name="description"
        label={copy.description}
        optional
        help={copy.descriptionHelp}
      >
        {(field) => <Textarea {...field} rows={2} />}
      </SettingFormRow>
      <SettingFormRow<V, "color"> name="color" label={copy.colour}>
        {(field) => (
          <SwatchGroup
            aria-label={copy.colour}
            size="sm"
            value={field.value}
            onValueChange={field.onChange}
            swatches={SERVICE_COLORS}
            includeValue
          />
        )}
      </SettingFormRow>
    </Section>
  );
}
