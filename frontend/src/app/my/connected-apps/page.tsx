import type { Metadata } from "next";
import { ConnectedAppsPage } from "@/components/oauth/connected-apps";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.connectedApps, robots: { index: false } };

export default function Page() {
  return <ConnectedAppsPage />;
}
