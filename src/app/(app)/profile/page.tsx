import { ProfileSettings } from "@/components/profile/profile-settings";
import { getRequiredUser } from "@/lib/data/trips";
import type { UserProfile } from "@/lib/types";

export default async function ProfilePage() {
  const { supabase, user } = await getRequiredUser();
  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle();
  const { count } = await supabase.from("trips").select("id", { count: "exact", head: true });

  return (
    <ProfileSettings
      profile={(profile as UserProfile | null) ?? null}
      email={user.email ?? ""}
      tripsCount={count ?? 0}
      createdAt={(profile as UserProfile | null)?.created_at ?? user.created_at ?? new Date().toISOString()}
    />
  );
}
