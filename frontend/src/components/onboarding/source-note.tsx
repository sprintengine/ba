"use client";

import { AiBadge } from "@/components/brand/logo";
import { useTemplates } from "@/lib/api/hooks";
import type { BusinessSetup } from "@/lib/api/types";
import { checkStep } from "@/lib/copy/setup";
import { RichText } from "@/components/common/rich-text";
import { Badge } from "@/components/ui/badge";
import type { DraftOrigin } from "./draft-storage";

/** Where the draft came from: an AI draft, or a template (picked, or matched when AI isn't configured). */
export function SourceNote({ setup, origin }: { setup: BusinessSetup; origin: DraftOrigin }) {
  const templates = useTemplates();
  const templateKey = origin.kind === "template" ? origin.key : setup.industry;
  const templateName =
    templates.data?.find((t) => t.key === templateKey)?.name ?? templateKey.replace(/_/g, " ");
  if (origin.kind === "ai" && setup.source === "ai") {
    return (
      <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <AiBadge className="text-sm font-medium text-foreground">{checkStep.byAi}</AiBadge>
        <span>{checkStep.byAiCheck}</span>
      </p>
    );
  }
  if (origin.kind === "ai") {
    return (
      <p className="min-w-0 text-sm text-muted-foreground">
        <Badge tone="neutral" className="mr-2">
          {checkStep.template}
        </Badge>
        <span>
          <RichText text={checkStep.fromTemplateNoAi(templateName)} />
        </span>
      </p>
    );
  }
  return (
    <p className="min-w-0 text-sm text-muted-foreground">
      <Badge tone="neutral" className="mr-2">
        {checkStep.template}
      </Badge>
      <span>
        <RichText text={checkStep.fromTemplate(templateName)} />
      </span>
    </p>
  );
}
