import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Signup"
};

export default function SignupPage() {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  return <AuthForm mode="signup" />;
}
