import type { Metadata } from "next";
import { shortLink } from "@/lib/copy/booking";
import { ShortLinkRedirect } from "@/components/booking/short-link-redirect";

export const metadata: Metadata = {
  title: shortLink.pageTitle,
  // Personal, code-based page: keep it out of search engines.
  robots: { index: false, follow: false },
};

/**
 * A reminder text's short link (docs/specs/sms.md S5). The browser swaps the code for the booking's manage link, so
 * that the backend's rate limit applies to each visitor and not to this server.
 */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ShortLinkRedirect code={code} />;
}
