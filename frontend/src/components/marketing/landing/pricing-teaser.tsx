import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { pricingTeaser } from "@/lib/copy/marketing";
import { PlanCards, PlanNotes } from "../pricing/plan-cards";
import { FREE_BOOKINGS, NEXT_PRICE } from "../plans";
import { PrismContainer, PrismHeading } from "./heading";

/** Pricing in brief: the three plans, flat on the page, with the full comparison a click away. */
export function PricingTeaser() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-24 py-20 sm:py-28">
      <PrismContainer>
        <PrismHeading
          id="pricing-title"
          label={pricingTeaser.label}
          title={pricingTeaser.title(FREE_BOOKINGS)}
          lit={pricingTeaser.titleEnd(NEXT_PRICE)}
          punch
          lead={pricingTeaser.body}
        />
        <div className="mt-12 sm:mt-14">
          <PlanCards heading="h3" />
        </div>
        <div className="mt-6">
          <PlanNotes />
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            href="/pricing"
            className="focus-ring group inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold"
          >
            {pricingTeaser.compare}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </PrismContainer>
    </section>
  );
}
