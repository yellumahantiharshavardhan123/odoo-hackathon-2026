"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { Activity } from "@/lib/types";
import { createActivityAction, updateActivityAction } from "@/lib/actions/trips";
import { activityCategories, activitySchema, type ActivityInput } from "@/lib/schemas";
import type { z } from "zod";

type ActivityFormValues = z.input<typeof activitySchema>;

export function ActivityForm({
  tripId,
  stopId,
  activity,
  onSaved
}: {
  tripId: string;
  stopId: string;
  activity?: Activity;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<ActivityFormValues, unknown, ActivityInput>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      title: activity?.title ?? "",
      category: activity?.category ?? "Sightseeing",
      estimated_cost: activity?.estimated_cost ?? 0,
      duration: activity?.duration ?? 60,
      notes: activity?.notes ?? ""
    }
  });

  function onSubmit(values: ActivityInput) {
    setSubmitting(true);
    startTransition(async () => {
      const result = activity
        ? await updateActivityAction(activity.id, tripId, values)
        : await createActivityAction(stopId, tripId, values);
      setSubmitting(false);
      if (result.ok) {
        toast.success(result.message);
        if (!activity) {
          form.reset({ title: "", category: "Sightseeing", estimated_cost: 0, duration: 60, notes: "" });
        }
        onSaved?.();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${activity?.id ?? stopId}-title`}>Activity name</Label>
          <Input id={`${activity?.id ?? stopId}-title`} placeholder="Sunset food walk" {...form.register("title")} />
          <FieldError message={form.formState.errors.title?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${activity?.id ?? stopId}-category`}>Category</Label>
          <NativeSelect id={`${activity?.id ?? stopId}-category`} {...form.register("category")}>
            {activityCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
          <FieldError message={form.formState.errors.category?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${activity?.id ?? stopId}-cost`}>Estimated cost</Label>
          <Input id={`${activity?.id ?? stopId}-cost`} type="number" min="0" step="5" {...form.register("estimated_cost")} />
          <FieldError message={form.formState.errors.estimated_cost?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${activity?.id ?? stopId}-duration`}>Duration minutes</Label>
          <Input id={`${activity?.id ?? stopId}-duration`} type="number" min="15" step="15" {...form.register("duration")} />
          <FieldError message={form.formState.errors.duration?.message} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${activity?.id ?? stopId}-notes`}>Notes</Label>
          <Textarea id={`${activity?.id ?? stopId}-notes`} placeholder="Reservation, timing, neighborhood, or booking notes." {...form.register("notes")} />
          <FieldError message={form.formState.errors.notes?.message} />
        </div>
      </div>
      <Button type="submit" loading={pending || submitting}>
        {activity ? <Save /> : <Plus />}
        {activity ? "Save activity" : "Add activity"}
      </Button>
    </form>
  );
}
