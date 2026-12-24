import type { Metadata } from "next";
import { privacy, terms } from "@/lib/copy/legal";
import { LegalDocument } from "@/components/marketing/legal/legal-document";

export const metadata: Metadata = {
  title: terms.metaTitle,
  description: terms.metaDescription,
  alternates: { canonical: "/legal/terms" },
  robots: { index: false },
};

export default function TermsPage() {
  return <LegalDocument copy={terms} related={{ href: "/legal/privacy", label: privacy.title }} />;
}
