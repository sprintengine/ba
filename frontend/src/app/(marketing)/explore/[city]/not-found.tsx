import Link from "next/link";
import { placeNotFound } from "@/lib/copy/explore";
import { DeadEndMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** An address for a place we don't list: the search is what they came for, so it says that and offers it. */
export default function PlaceNotFound() {
  return (
    <EmptyState
      size="lg"
      headingLevel={1}
      icon={<DeadEndMark />}
      title={placeNotFound.title}
      description={placeNotFound.body}
      action={
        <Button asChild variant="primary">
          <Link href="/explore">{placeNotFound.action}</Link>
        </Button>
      }
    />
  );
}
