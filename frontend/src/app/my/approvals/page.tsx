import type { Metadata } from "next";
import { CustomerRequestsPage } from "@/components/oauth/customer-approvals";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.approvals, robots: { index: false } };

export default function Page() {
  return <CustomerRequestsPage />;
}
