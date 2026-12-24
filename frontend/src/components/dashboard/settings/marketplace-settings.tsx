"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import type { MarketplaceSettings as Settings } from "@/lib/api/types";
import { errorMessage, isApiError } from "@/lib/api/client";
import { useMarketplaceSettings, useUpdateMarketplaceSettings } from "@/lib/api/hooks";
import { useBusinessContext } from "@/lib/business/business-context";
import { listingSettings as copy } from "@/lib/copy/settings";
import { ErrorState } from "@/components/common/feedback";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import {
  SettingFieldRow,
  SettingGroup,
  SettingLink,
  SettingRow,
  SettingsHeader,
  settingsStack,
} from "./settings-common";

/** Settings → Marketplace: list the business on bookanything.ie/explore (Growing and Busy plans). */
export function MarketplaceSettings() {
  const { business } = useBusinessContext();
  const settings = useMarketplaceSettings(business.id);
  return (
    <>
      <SettingsHeader segment="marketplace" lede />
      {settings.isError ? (
        <ErrorState error={settings.error} onRetry={() => settings.refetch()} />
      ) : settings.isPending ? (
        <div className={settingsStack} aria-busy aria-label={copy.loading}>
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : (
        <MarketplaceForm settings={settings.data} />
      )}
    </>
  );
}

function MarketplaceForm({ settings: s }: { settings: Settings }) {
  const { business } = useBusinessContext();
  const update = useUpdateMarketplaceSettings(business.id);
  // Unlisted businesses have no stored category: the choice is kept here and sent when listing.
  const [category, setCategory] = useState(s.category);
  const [planLimit, setPlanLimit] = useState<string | null>(null);
  const eligible = s.eligible && !planLimit;

  const save = async (listed: boolean, nextCategory = category) => {
    try {
      await update.mutateAsync({ listed, category: nextCategory });
      toast.success(
        listed ? (s.listed ? copy.done.category : copy.done.listed(business.name)) : copy.done.removed,
      );
    } catch (err) {
      if (isApiError(err) && err.code === "PLAN_LIMIT_REACHED") setPlanLimit(err.message);
      else toast.error(errorMessage(err));
    }
  };

  const onCategory = (key: string) => {
    setCategory(key);
    if (s.listed) void save(true, key);
  };

  return (
    <div className={settingsStack}>
      <SettingGroup title={copy.listing.title} description={copy.listing.body}>
        {!eligible && <UpgradeNote message={planLimit} />}
        <SettingFieldRow fit label={copy.listing.show} help={eligible ? copy.listing.showHelp : undefined}>
          <div className="flex items-center gap-2.5">
            <Badge tone={s.listed ? "success" : "neutral"} dot>
              {s.listed ? copy.listing.on : copy.listing.off}
            </Badge>
            <Switch
              checked={s.listed}
              disabled={!eligible || update.isPending}
              onCheckedChange={(on) => save(on)}
            />
          </div>
        </SettingFieldRow>
        <SettingFieldRow
          label={copy.listing.category}
          help={eligible ? copy.listing.categoryHelp : copy.listing.categoryLocked}
        >
          <Select value={category} onValueChange={onCategory} disabled={!eligible || update.isPending}>
            <SelectTrigger>
              <SelectValue placeholder={copy.listing.categoryPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {s.categories.map((c) => (
                <SelectItem key={c.key} value={c.key}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingFieldRow>
        <SettingLink
          external
          href={s.listed ? `/explore?q=${encodeURIComponent(business.name)}` : "/explore"}
          label={s.listed ? copy.listing.findMine : copy.listing.browse}
        />
      </SettingGroup>
      <SettingGroup title={copy.place.title} description={copy.place.body}>
        <LocationStatus settings={s} slug={business.slug} />
      </SettingGroup>
    </div>
  );
}

function UpgradeNote({ message }: { message: string | null }) {
  const { business } = useBusinessContext();
  return (
    <div role={message ? "alert" : undefined}>
      <SettingRow action label={copy.upgrade.title} help={message ?? copy.upgrade.body}>
        <Button asChild variant="secondary" size="sm">
          <Link href={dashboardHref(business.slug, "settings/billing")}>{copy.upgrade.action}</Link>
        </Button>
      </SettingRow>
    </div>
  );
}

function LocationStatus({ settings: s, slug }: { settings: Settings; slug: string }) {
  const general = (
    <Button asChild variant="secondary" size="sm">
      <Link href={dashboardHref(slug, "settings/general")}>
        <MapPin /> {copy.place.action}
      </Link>
    </Button>
  );
  switch (s.locationStatus) {
    case "located":
      return (
        <SettingRow action label={copy.place.found} help={copy.place.foundHelp(s.location?.precision)}>
          <Badge tone="success" dot>
            {copy.place.foundChip}
          </Badge>
        </SettingRow>
      );
    case "pending":
      return (
        <SettingRow action label={copy.place.checking} help={copy.place.checkingHelp}>
          <Badge tone="info" dot>
            {copy.place.checkingChip}
          </Badge>
        </SettingRow>
      );
    case "not_found":
      return (
        <SettingRow action label={copy.place.notFound} help={copy.place.notFoundHelp}>
          {general}
        </SettingRow>
      );
    case "missing_address":
      return (
        <SettingRow action label={copy.place.missing} help={copy.place.missingHelp}>
          {general}
        </SettingRow>
      );
  }
}
