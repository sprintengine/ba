"use client";

import { useCallback } from "react";
import { searchCenter, useMarketplaceMeta, useMarketplaceSearch } from "@/lib/api/hooks/use-marketplace";
import type { MarketplaceMeta, MarketplaceSearchResult } from "@/lib/api/types";
import {
  DEFAULT_FILTERS,
  clearRefinements,
  effectiveRadiusKm,
  hasRefinements,
  panelFilterCount,
  roundCoordinate,
  sanitizeFilters,
  toMarketplaceQuery,
  widerRadiusKm,
  type ExploreFilters,
  type ExplorePreset,
} from "@/lib/explore";
import { Button } from "@/components/ui/button";
import { CategoryChips } from "./category-chips";
import { ExploreResults, type EmptySuggestion } from "./explore-results";
import { FiltersPanel } from "./filters-panel";
import { useMounted } from "@/lib/hooks/use-mounted";
import { exploreFilters, exploreResults } from "@/lib/copy/explore";
import { LocationPicker } from "./location-picker";
import { MobileFilters } from "./mobile-filters";
import { SearchBox } from "./search-box";
import { useExploreFilters } from "./use-explore-filters";
import { useGeolocation } from "./use-geolocation";

const PANEL_DEFAULTS = {
  available: "any",
  minPrice: null,
  maxPrice: null,
  deals: false,
  radiusKm: null,
} satisfies Partial<ExploreFilters>;

/**
 * The public marketplace: search, category chips, city / "Near me", filters and paginated results.
 * All state is in the URL (see `lib/explore/filters.ts`). Render inside `<Suspense>` (it reads search params).
 */
export function ExplorePage({ preset = {} }: { preset?: ExplorePreset }) {
  const { filters: fromUrl, navigate } = useExploreFilters(preset);
  const metaQuery = useMarketplaceMeta();
  // The agent tools host can fill this query before this Suspense boundary hydrates: the first render has to match
  // the server's, which never has it.
  const mounted = useMounted();
  const metaData = mounted ? metaQuery.data : undefined;
  const filters = sanitizeFilters(fromUrl, metaData);
  const search = useMarketplaceSearch(toMarketplaceQuery(filters));

  const change = useCallback(
    (patch: Partial<ExploreFilters>) => navigate({ ...filters, ...patch }),
    [filters, navigate],
  );
  const geo = useGeolocation(({ latitude, longitude }) =>
    change({
      location: { kind: "near", lat: roundCoordinate(latitude), lng: roundCoordinate(longitude) },
      radiusKm: null,
    }),
  );

  // The infinite-query options type pages as `Page<Listing>`; the search endpoint returns the wider result.
  const pages = search.data?.pages as MarketplaceSearchResult[] | undefined;
  const centerLabel = searchCenter(pages)?.label ?? null;
  const scope = describeScope(filters, metaData, centerLabel);
  const radius = effectiveRadiusKm(filters);
  const wider = radius !== null ? widerRadiusKm(radius) : null;
  const panelCount = panelFilterCount(filters);

  const suggestions: EmptySuggestion[] = [];
  if (hasRefinements(filters))
    suggestions.push({
      label: exploreResults.clearFilters,
      onSelect: () => navigate(clearRefinements(filters)),
    });
  if (wider !== null)
    suggestions.push({ label: exploreResults.widen(wider), onSelect: () => change({ radiusKm: wider }) });
  if (filters.location.kind !== "anywhere") {
    suggestions.push({
      label: exploreResults.searchIreland,
      onSelect: () => change({ location: { kind: "anywhere" }, radiusKm: null }),
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        <SearchBox className="md:flex-1" value={filters.q} onCommit={(q) => change({ q })} />
        <LocationPicker
          cities={metaData?.cities}
          location={filters.location}
          onCityChange={(slug) => {
            geo.dismiss();
            change({ location: slug ? { kind: "city", slug } : { kind: "anywhere" }, radiusKm: null });
          }}
          onNearMe={geo.locate}
          geolocation={geo.state}
          onDismissError={geo.dismiss}
        />
      </div>

      <CategoryChips
        categories={metaData?.categories}
        loading={!mounted || metaQuery.isPending}
        value={filters.category}
        onValueChange={(category) => change({ category })}
      />

      <div className="flex flex-col gap-5">
        {/* A bar with room for it, one Filters button without: the free times are what people came for. */}
        <aside aria-labelledby="explore-filters-title" className="hidden items-start gap-6 xl:flex">
          <h2 id="explore-filters-title" className="sr-only">
            {exploreFilters.title}
          </h2>
          <FiltersPanel filters={filters} onChange={change} bar />
          {panelCount > 0 && (
            <Button variant="link" size="sm" onClick={() => change(PANEL_DEFAULTS)} className="ml-auto">
              {exploreFilters.clear}
            </Button>
          )}
        </aside>

        <section aria-labelledby="explore-results-title" className="@container flex min-w-0 flex-col gap-4">
          <div className="flex min-h-8 items-center justify-between gap-3">
            <h2 id="explore-results-title" className="text-sm font-medium text-muted-foreground">
              {scope}
            </h2>
            <MobileFilters
              filters={filters}
              activeCount={panelCount}
              onChange={change}
              onClear={() => change(PANEL_DEFAULTS)}
            />
          </div>
          <ExploreResults
            search={search}
            emptyDescription={emptyDescription(filters, metaData, centerLabel)}
            suggestions={suggestions}
            onReset={() => navigate(DEFAULT_FILTERS)}
          />
        </section>
      </div>
    </div>
  );
}

function cityName(filters: ExploreFilters, meta: MarketplaceMeta | undefined, centerLabel: string | null) {
  const location = filters.location;
  if (location.kind !== "city") return exploreResults.yourArea;
  return meta?.cities.find((c) => c.slug === location.slug)?.name ?? centerLabel ?? exploreResults.yourArea;
}

/** Under a heading that names the place and trade: "Within 20 km of Galway", "Within 25 km of you", "Businesses across Ireland". */
function describeScope(
  filters: ExploreFilters,
  meta: MarketplaceMeta | undefined,
  centerLabel: string | null,
): string {
  const city = cityName(filters, meta, centerLabel);
  const subject =
    meta?.categories.find((c) => c.key === filters.category)?.plural ?? exploreResults.businesses;
  const radius = effectiveRadiusKm(filters) ?? 0;
  switch (filters.location.kind) {
    case "anywhere":
      return exploreResults.acrossIreland(subject);
    case "near":
      return exploreResults.nearYou(radius);
    case "city":
      return exploreResults.nearCity(radius, city);
  }
}

function emptyDescription(
  filters: ExploreFilters,
  meta: MarketplaceMeta | undefined,
  centerLabel: string | null,
): string {
  const refined = hasRefinements(filters);
  const radius = effectiveRadiusKm(filters) ?? 0;
  const city = cityName(filters, meta, centerLabel);
  switch (filters.location.kind) {
    case "anywhere":
      return refined ? exploreResults.emptySearch : exploreResults.emptyEverywhere;
    case "near":
      return (refined ? exploreResults.emptySearchNearYou : exploreResults.emptyNearYou)(radius);
    case "city":
      return (refined ? exploreResults.emptySearchNearCity : exploreResults.emptyNearCity)(radius, city);
  }
}
