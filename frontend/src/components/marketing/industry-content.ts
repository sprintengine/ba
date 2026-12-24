import { INDUSTRIES, type IndustrySlug } from "@/components/shells/industries";
import { CAR_WASH } from "./industries/car-wash";
import { GP_PRACTICE } from "./industries/gp-practice";
import { MUSIC_LESSONS } from "./industries/music-lessons";
import { PHYSIO } from "./industries/physio";
import type { IndustryContent, PreviewContent } from "./industries/types";

/**
 * Example setups for `/for/[industry]` and the landing page, one file per industry in `industries/` (types in
 * `industries/types.ts`). The words around them are in `lib/copy/industries.ts`.
 * Service names, durations and prices mirror the backend templates
 * (`backend/…/templates/*Template.kt`) so what we show is what the template creates.
 * Business and people names are fictional.
 */

export const INDUSTRY_CONTENT: Record<IndustrySlug, IndustryContent> = {
  physio: PHYSIO,
  "car-wash": CAR_WASH,
  "music-lessons": MUSIC_LESSONS,
  "gp-practice": GP_PRACTICE,
};

export function industryContent(slug: string): IndustryContent | null {
  return (INDUSTRY_CONTENT as Record<string, IndustryContent | undefined>)[slug] ?? null;
}

/** Ordered like INDUSTRIES (nav, footer). */
export const INDUSTRY_LIST: IndustryContent[] = INDUSTRIES.map((i) => INDUSTRY_CONTENT[i.slug]);

/** Signup link that lands in onboarding with the template preselected. */
export function templateSignUpHref(templateKey: string): string {
  return `/sign-up?redirect_url=${encodeURIComponent(`/onboarding?template=${templateKey}`)}`;
}

/** The part of an industry's content that the booking preview (a client component) takes. */
export function previewContent(c: IndustryContent): PreviewContent {
  const { slug, color, business, vocabulary, services, preview } = c;
  return { slug, color, business, vocabulary, services, preview };
}
