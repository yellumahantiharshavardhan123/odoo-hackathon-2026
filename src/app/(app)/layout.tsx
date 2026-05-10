import { AppShell } from "@/components/layout/app-shell";
import { getRequiredUser } from "@/lib/data/trips";
import type { UserProfile } from "@/lib/types";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getRequiredUser();
  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle();

  return (
    <AppShell user={user} profile={(profile as UserProfile | null) ?? null}>
      {children}
    </AppShell>
  );
}
