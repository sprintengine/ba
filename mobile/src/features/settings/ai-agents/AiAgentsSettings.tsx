import { router, type Href } from "expo-router";
import { Share, StyleSheet, View } from "react-native";
import { Bot, ExternalLink, Share2 } from "lucide-react-native";
import { aiAppSettings as copy } from "@shared/copy/settings";
import type { AgentChangeKind, AiAgentsAccess, UpdateBusiness } from "@shared/api/types";
import { useUpdateBusiness } from "@shared/api/hooks/use-business";
import { useBusinessContext } from "@shared/business/business-context";
import { useVocabulary } from "@shared/vocabulary";
import { websiteUrl } from "~/lib/links";
import { Button, Card, Checkbox, EmptyState, RadioGroup, Section, Text, useTheme } from "~/ui";
import { useSaveFeedback } from "~/ui/form";
import { borderWidth, radius, space } from "~/ui/tokens";
import { SettingsPage } from "../SettingsPage";
import { accessOptions, BUSINESS_MCP_PATH, CONNECTED_APPS_PATH, KINDS } from "./options";

/**
 * Settings › AI agents (the website's AiAgentsSettings, §20.7–20.8): who may run this business from their own AI
 * apps, which of their changes go ahead without approval here, and how to connect. Only an owner changes the rules;
 * admins see them. Only offered where the deployment serves the business MCP (`aiAgentsAvailable`).
 */
export function AiAgentsSettings() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const update = useUpdateBusiness(business.id);
  const feedback = useSaveFeedback();
  const isOwner = business.myRole === "owner";
  const access = business.aiAgentsAccess ?? "admins";
  const auto = new Set(business.aiAgentsAutoApprove ?? []);

  if (!business.aiAgentsAvailable) {
    return (
      <SettingsPage segment="ai-agents">
        <Card>
          <EmptyState
            testID="ai-agents-unavailable"
            icon={Bot}
            title={copy.unavailable.heading}
            description={
              business.assistantAvailable ? copy.unavailable.bodyWithAssistant : copy.unavailable.body
            }
          />
        </Card>
      </SettingsPage>
    );
  }

  const save = (patch: UpdateBusiness, message: string) =>
    void feedback.run(() => update.mutateAsync(patch), message);

  const setKind = (kind: AgentChangeKind, on: boolean) => {
    const next = KINDS.map((k) => k.value).filter((k) => (k === kind ? on : auto.has(k)));
    save({ aiAgentsAutoApprove: next }, on ? copy.approval.turnedOn : copy.approval.turnedOff);
  };

  const locked = !isOwner || update.isPending;
  const ownerOnly = isOwner ? null : (
    <Text variant="callout" tone="muted">
      {copy.ownerOnly}
    </Text>
  );

  return (
    <SettingsPage segment="ai-agents">
      <Section title={copy.access.title} description={copy.access.body}>
        <RadioGroup<AiAgentsAccess>
          label={copy.access.title}
          hideLabel
          testID="ai-access"
          value={access}
          options={accessOptions(!!business.assistantAvailable)}
          disabled={locked}
          onChange={(value) => save({ aiAgentsAccess: value }, copy.access.saved)}
        />
        {ownerOnly}
      </Section>

      <Section title={copy.approval.title} description={copy.approval.body}>
        <View
          accessibilityRole="list"
          accessibilityLabel="Changes that people can approve in their AI app"
          style={styles.kinds}
        >
          {KINDS.map((k) => (
            <Checkbox
              key={k.value}
              testID={`ai-auto-${k.value}`}
              label={k.label}
              description={k.description(v)}
              checked={auto.has(k.value)}
              disabled={locked}
              onChange={(on) => setKind(k.value, on)}
            />
          ))}
        </View>
        <Text variant="callout" tone="muted">
          {copy.approval.note(v("bookings"))}
        </Text>
        {ownerOnly}
      </Section>

      <Section title={copy.connect.title} description={copy.connect.addressHelp}>
        <ServerUrl url={websiteUrl(BUSINESS_MCP_PATH)} />
        <View style={styles.links}>
          <Button
            testID="ai-help"
            variant="ghost"
            size="sm"
            icon={ExternalLink}
            label={copy.connect.guide}
            onPress={() => router.push({ pathname: "/connect-ai", params: { server: "business" } })}
          />
          <Button
            testID="ai-requests"
            variant="ghost"
            size="sm"
            label={copy.connect.requests}
            onPress={() => router.push(`/dashboard/${business.slug}/approvals` as Href)}
          />
          <Button
            testID="ai-connected-apps"
            variant="ghost"
            size="sm"
            label={copy.connect.apps}
            onPress={() => router.push(CONNECTED_APPS_PATH as Href)}
          />
        </View>
      </Section>
    </SettingsPage>
  );
}

/** The business MCP server's address: selectable, and shared (Copy is in the share sheet) since the app has no clipboard. */
function ServerUrl({ url }: { url: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.url}>
      <View
        style={[styles.urlBox, { backgroundColor: colors.surfaceSunken, borderColor: colors.border }]}
        accessible
        accessibilityLabel={`${copy.connect.address}, ${url}`}
      >
        <Text selectable numberOfLines={2} testID="ai-server-url">
          {url}
        </Text>
      </View>
      <Button
        testID="ai-share-url"
        variant="secondary"
        size="sm"
        icon={Share2}
        label="Share or copy the address"
        onPress={() => void Share.share({ message: url }).catch(() => undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kinds: { gap: space[2] },
  links: { gap: space[1] },
  url: { gap: space[2] },
  urlBox: {
    borderRadius: radius.lg,
    borderWidth: borderWidth.hairline,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
});
