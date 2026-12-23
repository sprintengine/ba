/**
 * `/connect-ai?server=customer|business`: add bookanything to Claude or ChatGPT (the website's help pages
 * `/help/ai-assistant` and `/help/ai-agents-for-business`, condensed). The server URL with Copy; Claude opens its
 * "Add custom connector" dialog filled in (its documented install link); ChatGPT has no such link, so the URL is copied
 * and its Plugins page opened, with the steps to follow there.
 */
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { AccessibilityInfo, Linking, StyleSheet, View } from "react-native";
import { Copy, ExternalLink, TriangleAlert } from "lucide-react-native";
import { aiAppSettings } from "@shared/copy/settings";
import { businessAiHelp, customerAiHelp } from "@shared/copy/help";
import { connectedApps } from "@shared/copy/account";
import { env } from "~/config/env";
import { logError } from "~/lib/logger";
import { openWebsite } from "~/lib/links";
import { Button, Card, Icon, ScreenScroll, Text, useTheme, useToast } from "~/ui";
import { radius, space } from "~/ui/tokens";
import {
  CHATGPT_PLUGINS_URL,
  HELP_PATHS,
  claudeConnectorLink,
  connectorName,
  mcpServerUrl,
  parseServer,
  reachableByAiApps,
  type McpServer,
} from "./connect-ai";

const INTRO: Record<McpServer, { lead: string; points: string[] }> = {
  customer: {
    lead: customerAiHelp.lead,
    points: [
      "It can find businesses and free times. It can book, move and cancel for you.",
      "Nothing changes until you say yes. We send you a notification when something is waiting for you.",
      "You can disconnect it at any time in Connected apps.",
    ],
  },
  business: {
    lead: businessAiHelp.lead,
    points: [
      businessAiHelp.whatItDoes.role,
      "It can look things up straight away. We send you a notification when a change needs your OK.",
      "You only connect once, even if you belong to more than one business. You can disconnect it at any time in Connected apps.",
    ],
  },
};

function Steps({ steps }: { steps: string[] }) {
  return (
    <View style={styles.steps} accessibilityRole="list">
      {steps.map((step, i) => (
        <View key={step} style={styles.step}>
          <Text variant="callout" tone="muted" numeric>
            {i + 1}.
          </Text>
          <Text variant="callout" style={styles.flex}>
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ConnectAiScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const server = parseServer(useLocalSearchParams<{ server?: string }>().server);
  const url = mcpServerUrl(env.webUrl, server);
  const intro = INTRO[server];
  const reachable = reachableByAiApps(url);
  const addressLabel = (server === "business" ? businessAiHelp : customerAiHelp).address.label;

  const copy = async () => {
    await Clipboard.setStringAsync(url);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    toast.show(connectedApps.addressCopied);
    AccessibilityInfo.announceForAccessibility(connectedApps.addressCopied);
  };

  const open = (link: string) =>
    Linking.openURL(link).catch((e: unknown) => {
      logError(e, { link: "ai-app" });
      toast.show("We couldn't open it. Copy the address and add it in the app yourself.", "danger");
    });

  return (
    <ScreenScroll testID="connect-ai">
      <Stack.Screen options={{ title: aiAppSettings.connect.title }} />
      <Text variant="body">{intro.lead}</Text>
      <View style={styles.points}>
        {intro.points.map((p) => (
          <Text key={p} variant="callout" tone="muted">
            • {p}
          </Text>
        ))}
      </View>

      <Card>
        <View style={styles.section}>
          <Text variant="title3">{addressLabel}</Text>
          <View
            style={[styles.url, { backgroundColor: colors.surfaceSunken, borderColor: colors.border }]}
            accessible
            accessibilityLabel={`${addressLabel}: ${url}`}
          >
            <Text variant="callout" selectable testID="mcp-server-url">
              {url}
            </Text>
          </View>
          <Button
            icon={Copy}
            label="Copy address"
            variant="secondary"
            onPress={() => void copy()}
            testID="copy-url"
          />
          {reachable ? null : (
            <View style={styles.warning} testID="unreachable-warning">
              <Icon icon={TriangleAlert} size={16} color="warningSoftForeground" />
              <Text variant="footnote" tone="warning" style={styles.flex}>
                This is a test address, so AI apps can&apos;t reach it. Use the address from the real
                bookanything app instead.
              </Text>
            </View>
          )}
          <Text variant="footnote" tone="muted">
            The first time that you use it, your AI app opens bookanything. Sign in there, then tap Allow.
          </Text>
        </View>
      </Card>

      <Card>
        <View style={styles.section}>
          <Text variant="title3">Claude</Text>
          <Text variant="callout" tone="muted">
            This opens Claude with bookanything already filled in. It then works on the Claude website, on
            your computer and on your phone.
          </Text>
          <Button
            icon={ExternalLink}
            label="Add to Claude"
            onPress={() => void open(claudeConnectorLink(connectorName(server), url))}
            testID="add-to-claude"
          />
          <Steps
            steps={[
              "Check the name and address, then tap Add. If you see boxes for a client ID or a secret, leave them empty.",
              "Tap Connect. Sign in to bookanything, then tap Allow.",
              "In a chat, tap +, then Connectors, and turn on bookanything.",
            ]}
          />
        </View>
      </Card>

      <Card>
        <View style={styles.section}>
          <Text variant="title3">ChatGPT</Text>
          <Text variant="callout" tone="muted">
            This copies the address and opens ChatGPT, where you paste it. Some ChatGPT plans don&apos;t allow
            it.
          </Text>
          <Button
            icon={ExternalLink}
            label="Copy address and open ChatGPT"
            variant="secondary"
            onPress={() => void copy().then(() => open(CHATGPT_PLUGINS_URL))}
            testID="open-chatgpt"
          />
          <Steps
            steps={[
              "Tap +, then Add custom MCP server. If you don't see it, first turn on Developer mode in Settings › Security and login.",
              "Type “bookanything” as the name.",
              "Under Connection, choose a public endpoint and paste the address.",
              "Tap Create as a plugin, then install it. Sign in to bookanything and tap Allow.",
              "Start a new chat. Type @ and choose bookanything.",
            ]}
          />
        </View>
      </Card>

      <Text variant="callout" tone="muted">
        Other AI apps work too, if they support “remote MCP servers” with “OAuth” sign-in. Paste the address
        where the app asks for a server URL. Menus in these apps change often. If yours look different, see
        the full guide.
      </Text>
      <View style={styles.links}>
        <Button
          variant="ghost"
          label="See the full guide"
          onPress={() => void openWebsite(HELP_PATHS[server])}
        />
        <Button
          variant="ghost"
          label={connectedApps.title}
          onPress={() => {
            if (router.canGoBack()) router.back();
            router.navigate("/my/connected-apps");
          }}
        />
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  points: { gap: space[1] },
  section: { gap: space[3] },
  url: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: space[3], paddingVertical: space[2.5] },
  warning: { flexDirection: "row", gap: space[2], alignItems: "flex-start" },
  steps: { gap: space[1.5] },
  step: { flexDirection: "row", gap: space[2] },
  flex: { flex: 1 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
});
