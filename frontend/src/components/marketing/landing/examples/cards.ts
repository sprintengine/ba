import type { IndustrySlug } from "@/components/shells/industries";
import { examples } from "@/lib/copy/marketing";

/** What a card on the page says. The photos are illustrations, so each is labelled by type of business, never by name. */
export type ExampleCard = {
  slug: ExampleSlug;
  label: string;
  /** Who works there and where. */
  shape: string;
  /** The kinds of appointment, in short. */
  types: string;
  photo: string;
  alt: string;
  /** The longer page for this kind of business, where there is one. */
  page?: IndustrySlug;
};

export type ExampleSlug = "hair-salon" | "gp-practice" | "car-wash" | "physio" | "music-teacher";

export const photoSrc = (photo: string, width: 480 | 960) => `/examples/${photo}-${String(width)}.webp`;
export const photoSrcSet = (photo: string) => `${photoSrc(photo, 480)} 480w, ${photoSrc(photo, 960)} 960w`;

const { cards } = examples;

export const EXAMPLE_CARDS: ExampleCard[] = [
  { slug: "hair-salon", photo: "hair-salon", ...cards.hairSalon },
  { slug: "gp-practice", photo: "gp-practice", page: "gp-practice", ...cards.gpPractice },
  { slug: "car-wash", photo: "car-wash", page: "car-wash", ...cards.carWash },
  { slug: "physio", photo: "physio", page: "physio", ...cards.physio },
  { slug: "music-teacher", photo: "music-teacher", page: "music-lessons", ...cards.musicTeacher },
];
