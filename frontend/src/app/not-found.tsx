import { DeadEndMark } from "@/components/brand/logo";
import type { Metadata } from "next";
import Link from "next/link";
import { MinimalShell } from "@/components/shells/minimal-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { notFound } from "@/lib/copy/shared";

export const metadata: Metadata = { title: notFound.pageTitle };

export default function NotFound() {
  return (
    <MinimalShell width="wide">
      <EmptyState
        size="lg"
        headingLevel={1}
        icon={<DeadEndMark />}
        title={notFound.title}
        description={notFound.body}
        action={
          <>
            <Button asChild variant="primary">
              <Link href="/explore">{notFound.findBusiness}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/">{notFound.home}</Link>
            </Button>
          </>
        }
      />
    </MinimalShell>
  );
}
