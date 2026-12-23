/**
 * Pure pieces of the onboarding wizard (the website's components/onboarding: describe-step, wizard-state,
 * review-step): the wizard's states, the describe form's rules, turning an AI or template setup into a draft, and
 * where a validation problem is fixed in the app's lighter review.
 */
import * as z from "zod";
import { formErrors } from "@shared/copy/shared";
import { checkStep, describeStep } from "@shared/copy/setup";
import { servicesPage } from "@shared/copy/services";
import type { AiDraftInput, BusinessSetup } from "@shared/api/types";
import { createDraft } from "@shared/onboarding/draft";
import type { SetupProblem } from "@shared/onboarding/problems";
import type { SetupDraft, SetupErrors } from "@shared/onboarding/types";

/** Where a draft came from: an AI draft (which may fall back to a template) or a template the owner picked. */
export type DraftOrigin = { kind: "ai" } | { kind: "template"; key: string };

/** The business the wizard just created (enough for the success step). */
export type CreatedBusiness = { id: string; slug: string; name: string };

export type WizardState =
  | { step: "describe" }
  /** Asking for an AI draft (`attempt` tells a stale response from the current one) or loading a template. */
  | { step: "drafting"; source: { kind: "ai"; attempt: number } | { kind: "template"; key: string } }
  | { step: "review"; draft: SetupDraft; origin: DraftOrigin }
  | { step: "success"; business: CreatedBusiness };

export type WizardStep = WizardState["step"];

/** The header's title for each step. */
export const STEP_TITLE: Record<WizardStep, string> = {
  describe: "New business",
  drafting: "New business",
  review: "Check",
  success: "Done",
};

/** The AI request is capped at 4000 characters; the name is added to the description. */
const DESCRIPTION_MAX = 3800;

export const describeSchema = z.object({
  name: z.string().trim().max(100, formErrors.tooLong(100)),
  description: z
    .string()
    .trim()
    .min(20, describeStep.errors.tooShort)
    .max(DESCRIPTION_MAX, formErrors.tooLong(DESCRIPTION_MAX)),
  websiteUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^https?:\/\/\S+\.\S+/.test(v) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v),
      describeStep.errors.website,
    ),
});
export type DescribeValues = z.infer<typeof describeSchema>;

export const EMPTY_DESCRIBE: DescribeValues = { name: "", description: "", websiteUrl: "" };

/** Examples to start from (the website's describe step). */
export const EXAMPLES: { label: string; text: string }[] = [0, 1, 4, 5].flatMap(
  (i) => describeStep.examples[i] ?? [],
);

/** "example.ie" → "https://example.ie"; empty → null. */
export function normaliseUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/** The AI request: the description, with the name the owner typed so the draft uses it. */
export function aiDraftInput(values: DescribeValues): AiDraftInput {
  const name = values.name.trim();
  const description = values.description.trim();
  return {
    description: name ? `${description}\n\nThe business is called ${name}.` : description,
    websiteUrl: normaliseUrl(values.websiteUrl),
  };
}

/** A draft from an AI or template setup, named what the owner typed (its address then follows that name). */
export function draftFrom(setup: BusinessSetup, name: string): SetupDraft {
  const typed = name.trim();
  return createDraft(typed ? { ...setup, name: typed, slug: null } : setup);
}

/** What opens to fix a problem: the business sheet, a service's, a resource's, or nothing editable here. */
export type FixTarget =
  | { sheet: "business" }
  | { sheet: "service"; index: number }
  | { sheet: "resource"; key: string }
  | { sheet: null };

export function fixTarget(problem: SetupProblem, setup: BusinessSetup): FixTarget {
  if (problem.section === "business") return { sheet: "business" };
  if (problem.section === "services" && problem.index !== null)
    return { sheet: "service", index: problem.index };
  if (problem.section === "resources" && problem.index !== null) {
    const key = setup.resources[problem.index]?.key;
    if (key) return { sheet: "resource", key };
  }
  return { sheet: null };
}

/** The errors under one item (`services[2].`), as `[field path after the prefix, message]`. */
export function errorsUnder(errors: SetupErrors, prefix: string): [string, string][] {
  return Object.entries(errors)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, message]) => [path.slice(prefix.length), message]);
}

/** "1 thing to fix" / "3 things to fix". */
export function problemCount(n: number): string {
  return checkStep.thingsToFix(n);
}

/** "2 options, 1 extra": what a service has beyond what the app edits here. */
export function serviceExtras(service: BusinessSetup["services"][number]): string | null {
  const parts: string[] = [];

  if (service.options.length) parts.push(servicesPage.row.options(service.options.length));
  if (service.addons.length) parts.push(servicesPage.row.extras(service.addons.length));
  return parts.length ? parts.join(", ") : null;
}

/** "2 booking questions and 1 customer group": the parts of a setup the app's review doesn't edit. */
export function alsoIncluded(setup: BusinessSetup): string | null {
  const parts: string[] = [];
  const q = setup.questions.length;
  const g = setup.customerGroups.length;
  if (q) parts.push(`${q} ${q === 1 ? "question" : "questions"}`);
  if (g) parts.push(`${g} customer ${g === 1 ? "group" : "groups"}`);
  return parts.length ? parts.join(" and ") : null;
}
