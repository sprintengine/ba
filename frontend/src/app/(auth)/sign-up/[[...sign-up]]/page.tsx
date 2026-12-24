import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { accountPageTitles } from "@/lib/copy/account";

export const metadata: Metadata = { title: accountPageTitles.signUp };

export default function SignUpPage() {
  return <AuthPage mode="sign-up" />;
}
