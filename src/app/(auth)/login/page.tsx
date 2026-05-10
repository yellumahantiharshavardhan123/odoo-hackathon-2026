import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Login"
};

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  const params = await searchParams;
  return <AuthForm mode="login" next={params.next} />;
}
