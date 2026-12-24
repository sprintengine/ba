import { useEffect } from "react";
import type { ErrorBoundaryProps } from "expo-router";
import { Bug } from "lucide-react-native";
import { brokenPage } from "@shared/copy/shared";
import { logError } from "~/lib/logger";
import { EmptyState, Screen } from "~/ui";

/**
 * Last resort for a render error in a route (Expo Router's `ErrorBoundary` export): report it and offer a retry
 * instead of a white screen. Data errors don't get here: screens show `<ErrorState>` for those.
 */
export function RootErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => logError(error, { boundary: "route" }), [error]);
  return (
    <Screen testID="route-error">
      <EmptyState
        icon={Bug}
        title={brokenPage.title}
        description="Something went wrong on our side. Try again. If it keeps happening, close the app and open it again."
        action={{ label: brokenPage.tryAgain, onPress: () => void retry() }}
      />
    </Screen>
  );
}
