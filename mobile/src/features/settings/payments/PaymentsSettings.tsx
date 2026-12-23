import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import {
  BadgePercent,
  CircleAlert,
  CircleCheck,
  CreditCard,
  FlaskConical,
  KeyRound,
  Plug,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { paymentSettings as copy } from "@shared/copy/settings";
import { controls } from "@shared/copy/shared";
import type { PaymentsStatus } from "@shared/api/types";
import {
  useCompleteConnectExisting,
  useConnectExistingPayments,
  useConnectPayments,
  useDisconnectPayments,
  usePaymentsStatus,
} from "@shared/api/hooks/use-payments";
import { useBusinessContext, usePermissions } from "@shared/business/business-context";
import {
  CONNECT_PATHS,
  connectMessage,
  connectReturn,
  disconnectWarning,
} from "@shared/payments/stripe-connect";
import { useRefetchOnFocus } from "~/api/use-refresh";
import { websiteUrl } from "~/lib/links";
import { Button, ErrorState, ListRow, Section, Skeleton, Text, useToast } from "~/ui";
import { useSaveFeedback } from "~/ui/form";
import { space } from "~/ui/tokens";
import { SettingsPage } from "../SettingsPage";
import { StatusLine } from "../StatusLine";
import { Note } from "./Note";

const STRIPE_DASHBOARD = "https://dashboard.stripe.com";

const LINK_KEYS = ["stripe", "code", "state", "reason"] as const;
type LinkParams = Partial<Record<(typeof LINK_KEYS)[number], string>>;

/** States whose answer this app already used (per launch): a code is spent the first time. */
const answered = new Set<string>();
function claimAnswer(state: string): boolean {
  if (answered.has(state)) return false;
  answered.add(state);
  return true;
}

type Path = "existing" | "create";

/**
 * Settings › Payments (the website's PaymentsSettings): Stripe Connect's state and, for owners, connecting it (an
 * account they already have, or a new one), updating or disconnecting it. Stripe's pages open over the app and come
 * back to the website's payments page: connecting an existing account runs in an authentication session, which hands
 * Stripe's answer back to the app to finish signed in; onboarding a new one runs in the in-app browser. The status is
 * read again when either closes.
 */
export function PaymentsSettings() {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const status = usePaymentsStatus(business.id);
  const connect = useConnectPayments(business.id);
  const connectExisting = useConnectExistingPayments(business.id);
  const complete = useCompleteConnectExisting(business.id);
  const disconnect = useDisconnectPayments(business.id);
  const feedback = useSaveFeedback();
  const toast = useToast();
  const [starting, setStarting] = useState<Path | null>(null);
  useRefetchOnFocus(status.refetch);

  const returnUrl = websiteUrl(`/dashboard/${business.slug}/settings/payments`);

  /** Finishes connecting with what Stripe's answer carried (`?stripe=complete|connect_error`), and says how it ended. */
  const finish = async (params: URLSearchParams) => {
    const back = connectReturn(params);
    // The same answer can reach us twice (the session's result and the link opening this screen): once is enough.
    if (!back || (back.kind === "complete" && !claimAnswer(back.state))) return;
    let outcome = back.kind === "outcome" ? back : null;
    if (back.kind === "complete") {
      try {
        outcome = {
          kind: "outcome",
          ...(await complete.mutateAsync({ code: back.code, state: back.state })),
        };
      } catch (err) {
        feedback.failed(err);
        return;
      }
    }
    if (!outcome) return;
    const said = connectMessage(outcome.outcome, outcome.currency, business.currency);
    if (said.tone === "success") feedback.saved(said.message);
    else toast.show(said.message, "danger");
  };
  const finishFromLink = useEffectEvent((params: URLSearchParams) => void finish(params));

  // Opened from a link carrying Stripe's answer (the website's payments page is an app link): finish it here.
  const link = useLocalSearchParams<LinkParams>();
  const seenLink = useRef<string | null>(null);
  useEffect(() => {
    if (!link.stripe) return;
    const params = new URLSearchParams();
    for (const key of LINK_KEYS) {
      const value = link[key];
      if (typeof value === "string") params.set(key, value);
    }
    // Once per answer, even if the screen renders again with the same link.
    if (seenLink.current === params.toString()) return;
    seenLink.current = params.toString();
    finishFromLink(params);
  }, [link]);

  const start = async (path: Path) => {
    setStarting(path);
    try {
      const mutation = path === "existing" ? connectExisting : connect;
      const { url } = await mutation.mutateAsync({ returnUrl });
      if (path === "existing" && returnUrl.startsWith("https://")) {
        // The website's https address (an associated domain) closes the session and gives us Stripe's answer.
        const result = await WebBrowser.openAuthSessionAsync(url, returnUrl, { preferUniversalLinks: true });
        if (result.type === "success") await finish(new URL(result.url).searchParams);
      } else {
        // Resolves when the person closes the browser (or Stripe sends them back to the website's page).
        await WebBrowser.openBrowserAsync(url);
      }
    } catch (err) {
      feedback.failed(err);
    } finally {
      setStarting(null);
      await status.refetch();
    }
  };

  const openDashboard = () => void WebBrowser.openBrowserAsync(STRIPE_DASHBOARD).catch(() => undefined);

  const confirmDisconnect = (oauth: boolean) =>
    Alert.alert(copy.disconnect.confirmTitle, disconnectWarning(business.name, oauth), [
      { text: controls.cancel, style: "cancel" },
      {
        text: copy.disconnect.button,
        style: "destructive",
        onPress: () => void feedback.run(() => disconnect.mutateAsync(), copy.disconnect.done),
      },
    ]);

  return (
    <SettingsPage segment="payments">
      {status.isError ? (
        <ErrorState error={status.error} onRetry={() => void status.refetch()} />
      ) : status.isPending ? (
        <View accessibilityLabel="Loading payments" testID="payments-loading">
          <Skeleton height={176} radius="2xl" />
        </View>
      ) : (
        <StatusCard
          s={status.data}
          canManage={perms.managePayments}
          starting={starting}
          onStart={(path) => void start(path)}
          onOpenDashboard={openDashboard}
          disconnecting={disconnect.isPending}
          onDisconnect={confirmDisconnect}
        />
      )}
      <View style={styles.notes}>
        <Note icon={BadgePercent} title={copy.how.fee} text={copy.how.feeHelp} />
        <Note icon={ShieldCheck} title={copy.how.money} text={copy.how.moneyHelp} />
      </View>
    </SettingsPage>
  );
}

function StatusCard({
  s,
  canManage,
  starting,
  onStart,
  onOpenDashboard,
  disconnecting,
  onDisconnect,
}: {
  s: PaymentsStatus;
  canManage: boolean;
  starting: Path | null;
  onStart: (path: Path) => void;
  onOpenDashboard: () => void;
  disconnecting: boolean;
  onDisconnect: (oauth: boolean) => void;
}) {
  if (s.provider === "none") {
    return (
      <Section title={copy.notReady.title} description={copy.notReady.body}>
        <StatusLine tone="neutral" icon={Plug} title={copy.notReady.label} text={copy.notReady.help} />
      </Section>
    );
  }
  if (s.provider === "dev") {
    return (
      <Section title={copy.test.title} description={copy.test.body}>
        <StatusLine tone="info" icon={FlaskConical} title={copy.test.label} text={copy.test.help} />
      </Section>
    );
  }
  if (s.connected) {
    const oauth = s.connectMethod === "oauth";
    const account = s.accountName ?? s.accountId;
    return (
      <Section
        title={s.chargesEnabled ? copy.account.title : copy.connect.title}
        description={s.chargesEnabled ? copy.account.body : copy.connect.body}
      >
        {s.chargesEnabled ? (
          <StatusLine
            tone="success"
            icon={CircleCheck}
            title={copy.account.ready}
            text={copy.account.readyHelp}
          />
        ) : (
          <StatusLine
            tone="warning"
            icon={CircleAlert}
            title={copy.account.waiting}
            text={
              s.detailsSubmitted
                ? copy.account.waitingReview
                : oauth
                  ? copy.account.waitingInStripe
                  : copy.account.waitingSetup
            }
          />
        )}
        {account ? (
          <Text variant="callout" tone="muted">
            {`${copy.account.name}: ${account}${oauth ? `. ${copy.account.nameHelp}` : ""}`}
          </Text>
        ) : null}
        {canManage ? (
          <View style={styles.actions}>
            {oauth ? (
              <Button
                testID="payments-dashboard"
                label={copy.account.open}
                variant={s.chargesEnabled ? "secondary" : "brand"}
                onPress={onOpenDashboard}
              />
            ) : (
              <Button
                testID="payments-connect"
                label={s.chargesEnabled ? copy.account.update : copy.account.finish}
                variant={s.chargesEnabled ? "secondary" : "brand"}
                loading={starting === "create"}
                onPress={() => onStart("create")}
              />
            )}
            <Button
              testID="payments-disconnect"
              label={copy.disconnect.label}
              variant="ghost"
              loading={disconnecting}
              onPress={() => onDisconnect(oauth)}
            />
          </View>
        ) : !s.chargesEnabled ? (
          <Text variant="callout" tone="muted">
            {copy.connect.ownerOnly}
          </Text>
        ) : null}
      </Section>
    );
  }
  return (
    <Section title={copy.connect.title} description={copy.connect.body}>
      <StatusLine
        tone="neutral"
        icon={CreditCard}
        title={copy.connect.chip}
        text={s.canConnectExisting ? copy.connect.helpWithChoice : copy.connect.help}
      />
      {!canManage ? (
        <Text variant="callout" tone="muted">
          {copy.connect.ownerOnly}
        </Text>
      ) : s.canConnectExisting ? (
        <View>
          <ListRow
            testID="payments-connect-existing"
            icon={KeyRound}
            title={CONNECT_PATHS.existing.title}
            subtitle={CONNECT_PATHS.existing.text}
            onPress={starting ? undefined : () => onStart("existing")}
            trailing={
              starting === "existing" ? <ActivityIndicator accessibilityLabel="Opening Stripe" /> : undefined
            }
            chevron={!starting}
          />
          <ListRow
            testID="payments-connect-create"
            icon={Sparkles}
            title={CONNECT_PATHS.create.title}
            subtitle={CONNECT_PATHS.create.text}
            onPress={starting ? undefined : () => onStart("create")}
            trailing={
              starting === "create" ? <ActivityIndicator accessibilityLabel="Opening Stripe" /> : undefined
            }
            chevron={!starting}
          />
        </View>
      ) : (
        <Button
          testID="payments-connect"
          label={copy.connect.start}
          variant="brand"
          loading={starting === "create"}
          onPress={() => onStart("create")}
        />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  notes: { gap: space[3] },
  actions: { gap: space[2] },
});
