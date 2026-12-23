import type { Metadata } from "next";
import { AcceptInvitation } from "@/components/invitations/accept-invitation";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = {
  title: accountPageTitles.invitation,
  robots: { index: false, follow: false },
};

/** Team invitation link from the email (architecture §13): accept after sign-in, then open the dashboard. */
export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <AcceptInvitation token={token} />;
}
