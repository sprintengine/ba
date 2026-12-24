import { router, Stack } from "expo-router";
import { SearchX } from "lucide-react-native";
import { notFound } from "@shared/copy/shared";
import { EmptyState, Screen } from "~/ui";

export default function NotFound() {
  return (
    <Screen testID="not-found">
      <Stack.Screen options={{ title: notFound.pageTitle, headerShown: true }} />
      <EmptyState
        icon={SearchX}
        title={notFound.title}
        description="The link may be wrong, or the page may only be on our website."
        action={{ label: notFound.home, onPress: () => router.replace("/") }}
      />
    </Screen>
  );
}
