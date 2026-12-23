import { router, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CircleAlert, ExternalLink, Loader, MapPin, MapPinOff, Search } from "lucide-react-native";
import { listingSettings as copy } from "@shared/copy/settings";
import type { MarketplaceSettings as Settings } from "@shared/api/types";
import { isApiError } from "@shared/api/client";
import { useMarketplaceSettings, useUpdateMarketplaceSettings } from "@shared/api/hooks/use-marketplace";
import { useBusinessContext } from "@shared/business/business-context";
import { useRefetchOnFocus } from "~/api/use-refresh";
import { openWebsite } from "~/lib/links";
import { Banner, Button, ErrorState, Section, Select, Skeleton, Switch } from "~/ui";
import { useSaveFeedback } from "~/ui/form";
import { space } from "~/ui/tokens";
import { SettingsPage } from "../SettingsPage";
import { StatusLine } from "../StatusLine";

/**
 * Settings › Marketplace (the website's MarketplaceSettings): list the business on bookanything's marketplace, its
 * category, and whether its address puts it on the map.
 */
export function MarketplaceSettings() {
  const { business } = useBusinessContext();
  const settings = useMarketplaceSettings(business.id);
  useRefetchOnFocus(settings.refetch);
  return (
    <SettingsPage segment="marketplace">
      {settings.isError && !settings.data ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : settings.data ? (
        <MarketplaceForm settings={settings.data} />
      ) : (
        <View style={styles.gap} accessible accessibilityLabel={copy.loading} testID="marketplace-loading">
          <Skeleton height={208} radius="2xl" />
          <Skeleton height={112} radius="2xl" />
        </View>
      )}
    </SettingsPage>
  );
}

function MarketplaceForm({ settings: s }: { settings: Settings }) {
  const { business } = useBusinessContext();
  const update = useUpdateMarketplaceSettings(business.id);
  const feedback = useSaveFeedback();
  // Unlisted businesses have no stored category: the choice is kept here and sent when listing.
  const [category, setCategory] = useState(s.category);
  const [planLimit, setPlanLimit] = useState(false);
  const eligible = s.eligible && !planLimit;

  const save = async (listed: boolean, nextCategory = category) => {
    try {
      await update.mutateAsync({ listed, category: nextCategory });
      feedback.saved(
        listed ? (s.listed ? copy.done.category : copy.done.listed(business.name)) : copy.done.removed,
      );
    } catch (err) {
      if (isApiError(err) && err.code === "PLAN_LIMIT_REACHED") setPlanLimit(true);
      else feedback.failed(err);
    }
  };

  const onCategory = (key: string) => {
    setCategory(key);
    if (s.listed) void save(true, key);
  };

  return (
    <View style={styles.sections}>
      {eligible ? null : (
        // App Store 3.1.1 / Google Play payments policy: the website's "See plans" card sells an upgrade; the app
        // only says the listing isn't in the plan, with no price, button or pointer to buy elsewhere.
        <Banner tone="info" title="Explore isn't in your plan" testID="marketplace-plan">
          You can&apos;t list your business on Explore with the plan that you have now.
        </Banner>
      )}
      <Section title={copy.listing.title} description={copy.listing.body}>
        <Switch
          testID="marketplace-listed"
          label={copy.listing.show}
          description={eligible ? copy.listing.showHelp : "Your plan doesn't include this."}
          value={s.listed}
          disabled={!eligible || update.isPending}
          onValueChange={(on) => void save(on)}
        />
        <Select
          testID="marketplace-category"
          label={copy.listing.category}
          placeholder={copy.listing.categoryPlaceholder}
          value={category || null}
          options={s.categories.map((c) => ({ value: c.key, label: c.label }))}
          onChange={onCategory}
        />
        <Button
          testID="marketplace-explore"
          variant="ghost"
          size="sm"
          icon={s.listed ? Search : ExternalLink}
          label={s.listed ? copy.listing.findMine : copy.listing.browse}
          accessibilityHint="Opens Explore in your browser"
          onPress={() =>
            void openWebsite(s.listed ? `/explore?q=${encodeURIComponent(business.name)}` : "/explore")
          }
        />
      </Section>
      <Section title={copy.place.title} description={copy.place.body}>
        <LocationStatus settings={s} slug={business.slug} />
      </Section>
    </View>
  );
}

function LocationStatus({ settings: s, slug }: { settings: Settings; slug: string }) {
  const general = (
    <Button
      testID="marketplace-open-general"
      variant="secondary"
      size="sm"
      icon={MapPin}
      label={copy.place.action}
      onPress={() => router.push(`/dashboard/${slug}/settings/general` as Href)}
    />
  );
  switch (s.locationStatus) {
    case "located":
      return (
        <StatusLine
          testID="marketplace-location"
          tone="success"
          icon={MapPin}
          title={copy.place.found}
          text={copy.place.foundHelp(s.location?.precision)}
        />
      );
    case "pending":
      return (
        <StatusLine
          testID="marketplace-location"
          tone="info"
          icon={Loader}
          title={copy.place.checking}
          text={copy.place.checkingHelp}
        />
      );
    case "not_found":
      return (
        <>
          <StatusLine
            testID="marketplace-location"
            tone="warning"
            icon={CircleAlert}
            title={copy.place.notFound}
            text={copy.place.notFoundHelp}
          />
          {general}
        </>
      );
    case "missing_address":
      return (
        <>
          <StatusLine
            testID="marketplace-location"
            tone="warning"
            icon={MapPinOff}
            title={copy.place.missing}
            text={copy.place.missingHelp}
          />
          {general}
        </>
      );
  }
}

const styles = StyleSheet.create({
  gap: { gap: space[4] },
  sections: { gap: space[6] },
});
