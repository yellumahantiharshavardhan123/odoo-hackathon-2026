"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, LogOut, Plane, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { LogoutButton } from "@/components/layout/logout-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserProfile } from "@/lib/types";
import { updateProfileAction } from "@/lib/actions/trips";
import { profileSchema, type ProfileInput } from "@/lib/schemas";
import { formatDate, initials } from "@/lib/utils";

export function ProfileSettings({
  profile,
  email,
  tripsCount,
  createdAt
}: {
  profile: Partial<UserProfile> | null;
  email: string;
  tripsCount: number;
  createdAt: string;
}) {
  const [pending, startTransition] = useTransition();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar ?? "");
  const displayName = profile?.name || email.split("@")[0] || "Traveler";
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: displayName,
      avatar: profile?.avatar ?? ""
    }
  });

  function onSubmit(values: ProfileInput) {
    startTransition(async () => {
      const result = await updateProfileAction(values);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <section className="glass-panel rounded-lg p-5 md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-cover bg-center bg-white/[0.06] text-xl font-semibold text-cyan-100"
              style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined}
              aria-label="Profile avatar"
            >
              {avatarUrl ? null : initials(displayName)}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Account Settings</p>
              <h1 className="text-3xl font-semibold tracking-normal">{displayName}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{email}</p>
            </div>
          </div>
          <LogoutButton />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={Plane} label="Saved trips" value={tripsCount.toString()} />
        <MetricCard icon={CalendarDays} label="Joined" value={formatDate(createdAt)} />
        <MetricCard icon={LogOut} label="Session" value="Authenticated" />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Profile Details</CardTitle>
          <CardDescription>Update the identity shown across Traveloop.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="profile-name">Name</Label>
              <Input id="profile-name" {...form.register("name")} />
              <FieldError message={form.formState.errors.name?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={email} readOnly />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="profile-avatar">Avatar URL</Label>
              <Input
                id="profile-avatar"
                placeholder="https://..."
                {...form.register("avatar")}
                onChange={(event) => {
                  form.setValue("avatar", event.target.value);
                  setAvatarUrl(event.target.value);
                }}
              />
              <FieldError message={form.formState.errors.avatar?.message} />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" loading={pending} variant="accent">
                <Save />
                Save profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex size-11 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
          <Icon className="size-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
