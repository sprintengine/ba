import type { Metadata } from "next";
import { pageTitles } from "@/lib/copy/dashboard";

export const metadata: Metadata = { title: pageTitles.offers };

export default function OffersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
