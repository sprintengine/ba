import type { Metadata } from "next";
import { NotificationsPage } from "@/components/notifications/notifications-page";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.notifications, robots: { index: false } };

export default function Page() {
  return <NotificationsPage />;
}
