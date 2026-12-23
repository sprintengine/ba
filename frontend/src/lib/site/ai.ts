/** Pure helpers for the AI site builder panel. */
import type { SiteAiStatus, SiteVersion } from "@/lib/api/types";
import { canUseCredits } from "@/lib/ai/credits";
import { aiTab, historyTab } from "@/lib/copy/website";

/**
 * Whether AI generation and edits are available: always with the built-in designer (no model, nothing to spend),
 * otherwise while the business has AI credits left.
 */
export function canUseSiteAi(ai: SiteAiStatus): boolean {
  return !ai.model || canUseCredits(ai.credits);
}

/** Starting points for conversational edits. */
export const EDIT_SUGGESTIONS = aiTab.ideas;

/** AI versions (generate/edit), newest first: the instruction history. */
export function aiHistory(versions: SiteVersion[]): SiteVersion[] {
  return versions
    .filter((v) => v.source === "ai_generate" || v.source === "ai_edit")
    .sort((a, b) => b.version - a.version);
}

export const VERSION_SOURCE_LABELS: Record<SiteVersion["source"], string> = historyTab.madeBy;
