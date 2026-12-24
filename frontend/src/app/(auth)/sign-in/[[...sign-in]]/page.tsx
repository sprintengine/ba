import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.signIn };

export default function SignInPage() {
  return <AuthPage mode="sign-in" />;
}
