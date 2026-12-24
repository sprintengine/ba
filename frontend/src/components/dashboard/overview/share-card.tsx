"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Globe } from "lucide-react";
import { useBusinessContext, usePermissions } from "@/lib/business/business-context";
import { overview } from "@/lib/copy/dashboard";
import { copyText } from "@/lib/utils";
import { useVocabulary } from "@/lib/vocabulary";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { toast } from "@/components/ui/toast";

const words = overview.share;

/** Where booking pages live, for a page showing a sample business: never the address of the machine it runs on. */
export const ShareOriginContext = createContext<string | null>(null);

/** The public booking page's link (copy, open) and whether it is live. */
export function ShareCard({ paused = false }: { paused?: boolean }) {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const { v } = useVocabulary();
  const sampleOrigin = useContext(ShareOriginContext);
  const origin =
    sampleOrigin ??
    (process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      (typeof window !== "undefined" ? window.location.origin : ""));
  const url = `${origin}/${business.slug}`;
  const display = url.replace(/^https?:\/\//, "");
  const draft = business.status !== "active";
  return (
    <Card>
      <CardHeader>
        <CardTitle headingLevel={2} className="flex items-center gap-2">
          {words.title}
          {draft ? (
            <Badge tone="warning">{words.draft}</Badge>
          ) : paused ? (
            <Badge tone="warning">{words.paused}</Badge>
          ) : (
            <Badge tone="success" dot>
              {words.live}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          {draft
            ? words.draftBody
            : paused
              ? words.pausedBody
              : perms.manageSettings
                ? words.liveBody
                : words.liveBodyStaff(v("customers"))}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-sunken py-1 pr-1 pl-3">
          <Globe className="size-4 shrink-0 text-subtle-foreground" />
          <span className="min-w-0 flex-1 truncate font-mono text-xs">{display}</span>
          <IconButton
            label={words.copy}
            size="sm"
            onClick={() => {
              void copyText(url);
              toast.success(words.copied);
            }}
          >
            <Copy />
          </IconButton>
          <IconButton
            label={words.open}
            size="sm"
            onClick={() => window.open(`/${business.slug}`, "_blank", "noopener")}
          >
            <ExternalLink />
          </IconButton>
        </div>
        {draft && perms.manageSettings && (
          <Button asChild size="sm" variant="secondary" className="self-start">
            <Link href={dashboardHref(business.slug, "settings/general")}>{words.publish}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
