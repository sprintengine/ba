import { Suspense } from "react";
import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { setupPage } from "@/lib/copy/setup";

export const metadata: Metadata = { title: setupPage.pageTitle, robots: { index: false } };

export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingWizard />
    </Suspense>
  );
}
