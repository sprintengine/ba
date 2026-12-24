import type { Metadata } from "next";
import { privacy, terms } from "@/lib/copy/legal";
import { LegalDocument } from "@/components/marketing/legal/legal-document";

export const metadata: Metadata = {
  title: privacy.metaTitle,
  description: privacy.metaDescription,
  alternates: { canonical: "/legal/privacy" },
  robots: { index: false },
};

export default function PrivacyPage() {
  return <LegalDocument copy={privacy} related={{ href: "/legal/terms", label: terms.title }} />;
}
