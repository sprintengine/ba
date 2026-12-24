import type { Metadata } from "next";
import { CustomerRequestPage } from "@/components/oauth/customer-approvals";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.approve, robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerRequestPage id={id} />;
}
