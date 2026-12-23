import type { MarketplaceCategory, MarketplaceCity, MarketplaceMeta } from "@/lib/api/types";
import { explorePage as copy } from "@/lib/copy/explore";

export type ExploreRoute = { city?: MarketplaceCity | null; category?: MarketplaceCategory | null };

export type ExploreRouteResult =
  | { status: "ok"; route: ExploreRoute }
  | { status: "not_found" }
  /** Meta couldn't be loaded: render the explorer anyway with generic copy. */
  | { status: "unavailable" };

/** Validate `/explore/[city]/[category]` segments against the marketplace meta. */
export function resolveExploreRoute(
  meta: MarketplaceMeta | null,
  citySlug: string,
  categoryKey?: string,
): ExploreRouteResult {
  if (!meta) return { status: "unavailable" };
  const city = meta.cities.find((c) => c.slug === citySlug);
  if (!city) return { status: "not_found" };
  if (categoryKey === undefined) return { status: "ok", route: { city } };
  const category = meta.categories.find((c) => c.key === categoryKey);
  return category ? { status: "ok", route: { city, category } } : { status: "not_found" };
}

export type ExploreSeo = { title: string; heading: string; description: string; canonical: string };

const SUFFIX = " | bookanything";

/** Title, H1, description and canonical path for an explore page. */
export function exploreSeo({ city, category }: ExploreRoute = {}): ExploreSeo {
  if (city && category) {
    const heading = copy.categoryTitle(category.plural, city.name);
    return {
      title: heading + SUFFIX,
      heading,
      description: withPitch(copy.categoryBody(category.plural.toLowerCase(), placeName(city))),
      canonical: `/explore/${city.slug}/${category.key}`,
    };
  }
  if (city) {
    const heading = copy.cityTitle(city.name);
    return {
      title: heading + SUFFIX,
      heading,
      description: withPitch(copy.cityBody(placeName(city))),
      canonical: `/explore/${city.slug}`,
    };
  }
  const heading = copy.title;
  return {
    title: heading + SUFFIX,
    heading,
    description: withPitch(copy.body),
    canonical: "/explore",
  };
}

const withPitch = (sentence: string) => `${sentence} ${copy.pitch}`;

/** "Galway" or "Bray, Co. Wicklow". */
function placeName(city: MarketplaceCity): string {
  return city.county && city.county !== city.name ? copy.county(city.name, city.county) : city.name;
}
