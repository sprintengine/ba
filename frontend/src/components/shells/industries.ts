/** Launch industries (architecture §11 `/for/[industry]`). Marketing pages and nav read from here. */
import { businessKinds } from "@/lib/copy/shared";
export const INDUSTRIES = [
  { slug: "physio", ...businessKinds.physio, template: "physio" },
  { slug: "car-wash", ...businessKinds.carWash, template: "car_wash" },
  { slug: "music-lessons", ...businessKinds.musicLessons, template: "music_lessons" },
  { slug: "gp-practice", ...businessKinds.gpPractice, template: "gp_practice" },
] as const;

export type IndustrySlug = (typeof INDUSTRIES)[number]["slug"];

export function findIndustry(slug: string) {
  return INDUSTRIES.find((i) => i.slug === slug) ?? null;
}
