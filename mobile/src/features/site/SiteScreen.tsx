import { Stack, useLocalSearchParams } from "expo-router";
import { PanelsTopLeft } from "lucide-react-native";
import { websiteEditor } from "@shared/copy/website";
import { openWebsiteInBrowser } from "~/lib/links";
import { RequireRole } from "~/shell/RequireRole";
import { EmptyState, ScreenScroll } from "~/ui";

/**
 * The site builder stays on the website on purpose (docs/mobile.md "What stays on the website"): it edits a
 * desktop-sized page with live previews. The app opens it in the system browser, not inside the app: the website's
 * dashboard around it links to Billing, where a plan is bought (App Store 3.1.1).
 */
export function SiteScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireRole min="admin">
      <Stack.Screen options={{ title: websiteEditor.title }} />
      <ScreenScroll testID="site">
        <EmptyState
          icon={PanelsTopLeft}
          title="Change your website in your browser"
          description="It works best on a bigger screen. You may need to sign in again there. You can then change the design, words and photos, and publish them."
          action={{
            label: "Open in your browser",
            onPress: () => void openWebsiteInBrowser(`/dashboard/${slug}/site`),
          }}
        />
      </ScreenScroll>
    </RequireRole>
  );
}
