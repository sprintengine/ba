"use client";

import { useMemo } from "react";
import { Clock, RotateCw, SearchX } from "lucide-react";
import type { useMarketplaceSearch } from "@/lib/api/hooks/use-marketplace";
import { errorMessage, isApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { exploreResults as copy } from "@/lib/copy/explore";
import { errorState } from "@/lib/copy/shared";
import { ErrorState } from "@/components/common/feedback";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListingCard, ListingCardSkeleton } from "./listing-card";

type SearchResult = ReturnType<typeof useMarketplaceSearch>;

/** A way out of an empty result, e.g. "Clear filters" or "Widen to 50 km". */
export type EmptySuggestion = { label: string; onSelect: () => void };

const GRID = "grid gap-3 sm:gap-4 @4xl:grid-cols-2";

/** Results list: skeletons, errors (incl. rate limiting and bad filters), empty state and "Show more". */
export function ExploreResults({
  search,
  emptyDescription,
  suggestions,
  onReset,
}: {
  search: SearchResult;
  emptyDescription: string;
  suggestions: EmptySuggestion[];
  onReset: () => void;
}) {
  const items = useMemo(() => search.data?.pages.flatMap((p) => p.items) ?? [], [search.data]);

  if (search.isPending) {
    return (
      <div role="status" aria-label={copy.loading} className={GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <ListingCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (search.isError && !search.data) {
    return <ResultsError error={search.error} onRetry={() => search.refetch()} onReset={onReset} />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<SearchX />}
        title={copy.empty}
        description={emptyDescription}
        action={suggestions.map((s, i) => (
          <Button key={s.label} variant={i === 0 ? "primary" : "secondary"} onClick={s.onSelect}>
            {s.label}
          </Button>
        ))}
      />
    );
  }

  // Previous results stay visible (dimmed) while a new search loads.
  const refreshing = search.isPlaceholderData;
  return (
    <div className="flex flex-col gap-6">
      <p aria-live="polite" className="sr-only">
        {search.hasNextPage ? copy.countMore(copy.count(items.length)) : copy.count(items.length)}
      </p>
      <ul
        aria-busy={refreshing || undefined}
        className={cn(GRID, "transition-opacity duration-200", refreshing && "opacity-60")}
      >
        {items.map((listing) => (
          <li key={listing.business.id} className="flex *:flex-1">
            <ListingCard listing={listing} />
          </li>
        ))}
      </ul>
      {search.isFetchNextPageError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 text-center text-sm text-muted-foreground"
        >
          <p>{errorMessage(search.error, copy.moreFailed)}</p>
          <Button variant="secondary" onClick={() => search.fetchNextPage()}>
            <RotateCw /> {errorState.tryAgain}
          </Button>
        </div>
      ) : (
        search.hasNextPage && (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              size="lg"
              loading={search.isFetchingNextPage}
              onClick={() => search.fetchNextPage()}
            >
              {copy.showMore}
            </Button>
          </div>
        )
      )}
    </div>
  );
}

function ResultsError({
  error,
  onRetry,
  onReset,
}: {
  error: unknown;
  onRetry: () => void;
  onReset: () => void;
}) {
  if (isApiError(error) && error.code === "RATE_LIMITED") {
    return (
      <EmptyState
        icon={<Clock />}
        title={copy.tooMany}
        description={copy.tooManyBody}
        action={
          <Button variant="secondary" onClick={onRetry}>
            <RotateCw /> {errorState.tryAgain}
          </Button>
        }
      />
    );
  }
  if (isApiError(error) && error.code === "INVALID_REQUEST") {
    return (
      <EmptyState
        icon={<SearchX />}
        title={copy.badFilters}
        description={errorMessage(error)}
        action={
          <Button variant="primary" onClick={onReset}>
            {copy.resetFilters}
          </Button>
        }
      />
    );
  }
  return <ErrorState error={error} title={copy.failed} onRetry={onRetry} />;
}
