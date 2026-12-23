"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, Globe } from "lucide-react";
import { AiIcon } from "@/components/brand/logo";
import { useAiBusinessDraft } from "@/lib/api/hooks";
import { isApiError } from "@/lib/api/client";
import type { BusinessSetup } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormRootError, applyApiErrors } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { describeStep, setupPage } from "@/lib/copy/setup";
import { GeneratingState } from "./generating-state";

export const EXAMPLES = describeStep.examples;

const schema = z.object({
  description: z.string().trim().min(20, describeStep.errors.tooShort).max(4000, describeStep.errors.tooLong),
  websiteUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^https?:\/\/\S+\.\S+/.test(v) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v),
      describeStep.errors.website,
    ),
});
export type DescribeValues = z.infer<typeof schema>;

function normaliseUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

export function DescribeStep({
  initial,
  onBack,
  onDraft,
}: {
  initial: DescribeValues;
  onBack: () => void;
  /** Called with the draft and the values that produced it (to restore the form later). */
  onDraft: (setup: BusinessSetup, values: DescribeValues) => void;
}) {
  const form = useForm<DescribeValues>({ resolver: zodResolver(schema), defaultValues: initial });
  const draft = useAiBusinessDraft();
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{ setup: BusinessSetup; values: DescribeValues } | null>(null);
  const description = useWatch({ control: form.control, name: "description" });

  async function submit(values: DescribeValues) {
    setGenerating(true);
    setResult(null);
    try {
      const setup = await draft.mutateAsync({
        description: values.description,
        websiteUrl: normaliseUrl(values.websiteUrl),
      });
      setResult({ setup, values });
    } catch (err) {
      setGenerating(false);
      if (isApiError(err) && err.code === "RATE_LIMITED") {
        form.setError("root", {
          message: describeStep.errors.tooMany,
        });
      } else {
        applyApiErrors(form, err);
      }
    }
  }

  if (generating) {
    return (
      <GeneratingState
        description={form.getValues("description")}
        done={!!result}
        onFinished={() => result && onDraft(result.setup, result.values)}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl animate-rise flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="-ml-3 self-start text-muted-foreground" onClick={onBack}>
          <ArrowLeft />
          {setupPage.back}
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{describeStep.title}</h1>
        <p className="text-base text-pretty text-muted-foreground">{describeStep.intro}</p>
      </div>

      <Form form={form} onSubmit={submit} className="gap-6">
        <FormField name="description" label={describeStep.about} required>
          {(field) => (
            <Textarea
              {...field}
              rows={6}
              autoFocus
              className="min-h-40 text-base sm:text-[0.9375rem] sm:leading-7"
              placeholder={describeStep.aboutPlaceholder}
            />
          )}
        </FormField>

        <div className="-mt-3 flex flex-col gap-2">
          <p className="text-xs font-medium text-subtle-foreground" id="examples-label">
            {describeStep.examplesTitle}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="examples-label">
            {EXAMPLES.map((ex) => {
              const active = description === ex.text;
              return (
                <button
                  key={ex.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    form.setValue("description", ex.text, {
                      shouldValidate: form.formState.isSubmitted,
                      shouldDirty: true,
                    })
                  }
                  className={cn(
                    "inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors pointer-coarse:h-11 pointer-coarse:px-4",
                    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    active
                      ? "border-brand-border bg-brand-soft text-brand-soft-foreground"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground dark:bg-surface-raised",
                  )}
                >
                  {ex.label}
                </button>
              );
            })}
          </div>
        </div>

        <FormField name="websiteUrl" label={describeStep.website} optional help={describeStep.websiteHelp}>
          {(field) => (
            <Input
              {...field}
              type="url"
              inputMode="url"
              autoComplete="url"
              leading={<Globe />}
              placeholder={describeStep.websitePlaceholder}
            />
          )}
        </FormField>

        <FormRootError />

        <div className="flex flex-col-reverse items-stretch gap-3 border-t border-border-subtle pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{describeStep.nothingLive}</p>
          <Button type="submit" variant="primary" size="lg">
            <AiIcon />
            {describeStep.submit}
          </Button>
        </div>
      </Form>
    </div>
  );
}
