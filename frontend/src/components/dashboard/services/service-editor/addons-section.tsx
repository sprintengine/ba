"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { serviceForm } from "@/lib/copy/services";
import type { ServiceFormValues as V } from "@/lib/services/service-form";
import { SERVICE_LIMITS } from "@/lib/validation/limits";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NumberInput } from "@/components/ui/number-input";
import { Section } from "./section";

const copy = serviceForm.extras;

export function AddonsSection() {
  const business = useCurrentBusiness();
  const form = useFormContext<V>();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "addons" });
  return (
    <Section
      title={copy.title}
      description={copy.body}
      action={
        <Button
          size="xs"
          variant="secondary"
          disabled={fields.length >= SERVICE_LIMITS.addons}
          onClick={() => append({ name: "", description: "", extraMinutes: 0, priceCents: 0 })}
        >
          <Plus /> {copy.add}
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-subtle-foreground">{copy.none}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_6.5rem_7.5rem_auto] items-start gap-2">
              <FormField<V, `addons.${number}.name`> name={`addons.${i}.name`}>
                {(field) => <Input {...field} placeholder={copy.name} aria-label={copy.nameOf(i + 1)} />}
              </FormField>
              <FormField<V, `addons.${number}.extraMinutes`> name={`addons.${i}.extraMinutes`}>
                {(field) => (
                  <NumberInput
                    mode="decimal"
                    value={field.value}
                    onValueChange={(n) => field.onChange(n ?? 0)}
                    unit={copy.minutes}
                    aria-label={copy.minutesOf(i + 1)}
                  />
                )}
              </FormField>
              <FormField<V, `addons.${number}.priceCents`> name={`addons.${i}.priceCents`}>
                {(field) => (
                  <MoneyInput
                    value={field.value}
                    onValueChange={(c) => field.onChange(c ?? 0)}
                    currency={business.currency}
                    aria-label={copy.priceOf(i + 1)}
                  />
                )}
              </FormField>
              <IconButton label={copy.remove(i + 1)} size="md" onClick={() => remove(i)}>
                <Trash2 />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
