"use client";

import { BetaPill } from "@/components/brand/beta-pill";
import { usePublicBeta } from "@/lib/api/public-beta";
import { cn } from "@/lib/utils";

/**
 * The beta offer under the plans, while the beta is on (website.md W14, pricing.md P17). It sits below the cards, so
 * that it appears after the page has loaded without pushing the plans down.
 */
export function BetaOffer({ className }: { className?: string }) {
  if (!usePublicBeta()) return null;
  return (
    <p className={cn("flex items-center justify-center gap-2 text-center text-sm font-medium", className)}>
      <BetaPill />
      Start a paid plan during the beta and get 50% off for your first 12 months.
    </p>
  );
}
