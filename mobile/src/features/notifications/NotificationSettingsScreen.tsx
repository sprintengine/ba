/**
 * `/my/notifications` (the website's page): everything recent, push notifications on this device, and which kinds are
 * also emailed (team kinds only for members of a business).
 */
import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { notifications as copy } from "@shared/copy/account";
import { errorMessage } from "@shared/api/client";
import { useMe } from "@shared/api/hooks/use-me";
import {
  useMarkAllNotificationsRead,
  useNotifications,
  useNotificationSettings,
  useUpdateNotificationSettings,
} from "@shared/api/hooks/use-notifications";
import type { NotificationKind } from "@shared/api/types";
import { Button, Card, ErrorState, Screen, Skeleton, Switch, Text, useToast } from "~/ui";
import { space } from "~/ui/tokens";
import { NotificationList } from "./NotificationList";
import { PushPermissionCard } from "./push/PushPermissionCard";

export function NotificationSettingsScreen() {
  const list = useNotifications();
  const readAll = useMarkAllNotificationsRead();
  const unread = list.data?.unreadCount ?? 0;
  return (
    <Screen testID="notification-settings">
      <Stack.Screen options={{ title: copy.title }} />
      <NotificationList
        header={
          <View style={styles.header}>
            <Text variant="callout" tone="muted">
              We always tell you here when something needs you. You choose what we email you about too.
            </Text>
            <PushPermissionCard always />
            {unread > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                label={copy.markAllRead}
                loading={readAll.isPending}
                onPress={() => readAll.mutate()}
              />
            ) : null}
          </View>
        }
        footer={<EmailSettings />}
      />
    </Screen>
  );
}

function EmailSettings() {
  const me = useMe();
  const settings = useNotificationSettings();
  const toast = useToast();
  const update = useUpdateNotificationSettings();
  const isMember = (me.data?.memberships.length ?? 0) > 0;
  const kinds = settings.data?.items.filter((k) => k.forCustomers || (isMember && k.forMembers)) ?? [];

  const toggle = (kind: NotificationKind, on: boolean) =>
    update.mutate(
      { [kind]: on },
      {
        onSuccess: () => toast.show(on ? copy.email.on : copy.email.off),
        onError: (err) => toast.show(errorMessage(err), "danger"),
      },
    );

  return (
    <View style={styles.email} testID="email-settings">
      <Text variant="title3">{copy.email.title}</Text>
      <Text variant="callout" tone="muted">
        {copy.email.help(me.data?.user.email ?? copy.email.yourEmail)}
      </Text>
      <Card>
        {settings.isError ? (
          <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
        ) : !settings.data || me.isPending ? (
          <View style={styles.loading}>
            <Skeleton height={96} />
          </View>
        ) : (
          kinds.map((k) => (
            <Switch
              key={k.kind}
              label={k.label}
              description={k.description}
              value={k.email}
              disabled={update.isPending}
              onValueChange={(on) => toggle(k.kind, on)}
              testID={`email-${k.kind}`}
            />
          ))
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[3] },
  email: { padding: space[4], gap: space[2] },
  loading: { padding: space[4] },
});
