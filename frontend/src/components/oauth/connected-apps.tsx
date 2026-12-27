"use client";

import { useMemo } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useConnectedApps } from "@/lib/api/hooks";
import type { ConnectedApp } from "@/lib/api/types";
import { AI_HELP_PATH } from "@/lib/oauth/app-url";
import { viewerTimeZone } from "@/lib/oauth/format";
import { connectedApps } from "@/lib/copy/account";
import { accountMenu } from "@/lib/copy/shared";
import { ErrorState } from "@/components/common/feedback";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ExamplePreview } from "@/components/ui/example-preview";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { textLink } from "@/components/ui/text-link";
import { AgentSettingsCard } from "./agent-settings-card";
import { ConnectedAppCard } from "./connected-app-card";

/** Sample content for the real card, on a page with no apps yet. */
const EXAMPLE_APP: ConnectedApp = {
  id: "example",
  clientId: "example",
  name: connectedApps.example.name,
  clientUri: null,
  kind: "dynamic",
  redirectHost: connectedApps.example.host,
  audience: "customer",
  scopes: [
    { key: "bookings:read", label: connectedApps.example.see, description: "" },
    { key: "bookings:write", label: connectedApps.example.book, description: "" },
  ],
  connectedAt: "2026-01-01T09:00:00Z",
  lastUsedAt: null,
};

/** /my/connected-apps: apps and AI assistants the person allowed to use their account. */
export function ConnectedAppsPage() {
  const apps = useConnectedApps();
  const timeZone = useMemo(() => viewerTimeZone(), []);

  return (
    <>
      <PageHeader
        back={{ href: "/my/bookings", label: accountMenu.myBookings }}
        title={connectedApps.title}
        description={connectedApps.intro}
      />
      {apps.isError ? (
        <ErrorState error={apps.error} onRetry={() => apps.refetch()} />
      ) : !apps.data ? (
        <div className="flex flex-col gap-3" role="status" aria-busy aria-label={connectedApps.loading}>
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : apps.data.length === 0 ? (
        <div className="flex flex-col gap-2">
          <ExamplePreview>
            <ConnectedAppCard app={EXAMPLE_APP} timeZone="UTC" />
          </ExamplePreview>
          <EmptyState
            size="sm"
            headingLevel={2}
            title={connectedApps.emptyTitle}
            description={connectedApps.empty}
            action={
              <Button asChild variant="secondary">
                <Link href={AI_HELP_PATH}>
                  <BookOpen /> {connectedApps.how}
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {apps.data.map((app) => (
              <li key={app.id}>
                <ConnectedAppCard app={app} timeZone={timeZone} />
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <AgentSettingsCard />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            {connectedApps.another}{" "}
            <Link href={AI_HELP_PATH} className={textLink}>
              {connectedApps.how}
            </Link>
          </p>
        </>
      )}
    </>
  );
}
