"use client";

import { dashboardPage } from "@/lib/copy/dashboard";
import { notFound } from "@/lib/copy/shared";
import { DeadEndMark } from "@/components/brand/logo";
import Link from "next/link";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useCurrentBusiness } from "@/lib/business/business-context";

export default function DashboardNotFound() {
  const business = useCurrentBusiness();
  return (
    <EmptyState
      size="md"
      headingLevel={1}
      icon={<DeadEndMark />}
      title={notFound.title}
      description={notFound.body}
      action={
        <Button asChild variant="primary">
          <Link href={dashboardHref(business.slug)}>{dashboardPage.backToToday}</Link>
        </Button>
      }
    />
  );
}
