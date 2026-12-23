import { CloudOff, TriangleAlert } from "lucide-react-native";
import { errorMessage, isApiError } from "@shared/api/client";
import { errorState } from "@shared/copy/shared";
import { EmptyState } from "./EmptyState";

export type ErrorStateProps = {
  error: unknown;
  /** Heading; defaults to one that fits the error (offline vs failed). */
  title?: string;
  onRetry?: () => void;
};

/**
 * A failed load, with the API's own message and a retry. "We can't connect right now" when offline or the backend is
 * down (the website's ErrorState copy).
 */
export function ErrorState({ error, title, onRetry }: ErrorStateProps) {
  const unavailable = isApiError(error) && error.isUnavailable;
  return (
    <EmptyState
      testID="error-state"
      icon={unavailable ? CloudOff : TriangleAlert}
      title={unavailable ? errorState.offline.title : (title ?? errorState.title)}
      description={unavailable ? errorState.offline.body : errorMessage(error)}
      action={onRetry ? { label: errorState.tryAgain, onPress: onRetry } : undefined}
    />
  );
}
