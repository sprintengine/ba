import { DeadEndMark } from "@/components/brand/logo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "@/lib/copy/marketing";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: notFound.title };

/** Under the marketing nav, which already carries the logo and the way home. */
export default function MarketingNotFound() {
  return (
    <EmptyState
      size="lg"
      headingLevel={1}
      icon={<DeadEndMark />}
      title={notFound.title}
      description={notFound.body}
      action={
        <Button asChild variant="primary">
          <Link href="/explore">{notFound.action}</Link>
        </Button>
      }
    />
  );
}
