import { QUESTION_LIMITS as L } from "./limits";
import { formErrors } from "@/lib/copy/shared";

/**
 * What's wrong with a choice question's choices, if anything. One rule set for the dashboard's question dialog and
 * onboarding, mirroring the backend's `validateQuestion` (which `SetupValidation` also runs): 1 to 50 choices, each 1
 * to 100 characters.
 */
export function choicesProblem(choices: readonly string[]): string | null {
  if (choices.length === 0) return formErrors.choices.none;
  if (choices.length > L.options) return formErrors.choices.tooMany(L.options);
  if (choices.some((c) => !c.trim())) return formErrors.choices.empty;
  if (choices.some((c) => c.length > L.optionLength)) return formErrors.choices.tooLong(L.optionLength);
  return null;
}
