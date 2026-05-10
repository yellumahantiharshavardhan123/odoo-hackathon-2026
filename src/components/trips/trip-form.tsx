"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { TripDetails } from "@/lib/types";
import { createTripAction, updateTripAction } from "@/lib/actions/trips";
import { tripSchema, tripStatuses, type TripInput } from "@/lib/schemas";
import type { z } from "zod";

type TripFormValues = z.input<typeof tripSchema>;

export function TripForm({
  trip,
  onSaved
}: {
  trip?: TripDetails;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<TripFormValues, unknown, TripInput>({
    resolver: zodResolver(tripSchema),
    defaultValues: {
      title: trip?.title ?? "",
      description: trip?.description ?? "",
      start_date: trip?.start_date ?? "",
      end_date: trip?.end_date ?? "",
      status: trip?.status ?? "planning",
      total_budget: trip?.total_budget ?? 0
    }
  });

  function onSubmit(values: TripInput) {
    setSubmitting(true);
    startTransition(async () => {
      if (trip) {
        const result = await updateTripAction(trip.id, values);
        setSubmitting(false);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success(result.message);
        onSaved?.();
        router.refresh();
        return;
      }

      const result = await createTripAction(values);
      setSubmitting(false);
      if (!result.ok || !result.data) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      router.push(`/trips/${result.data.tripId}`);
    });
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Trip title</Label>
          <Input id="title" placeholder="Japan spring loop" {...form.register("title")} />
          <FieldError message={form.formState.errors.title?.message} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" placeholder="A concise note about the kind of trip you want." {...form.register("description")} />
          <FieldError message={form.formState.errors.description?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start_date">Start date</Label>
          <Input id="start_date" type="date" {...form.register("start_date")} />
          <FieldError message={form.formState.errors.start_date?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_date">End date</Label>
          <Input id="end_date" type="date" {...form.register("end_date")} />
          <FieldError message={form.formState.errors.end_date?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <NativeSelect id="status" {...form.register("status")}>
            {tripStatuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </NativeSelect>
          <FieldError message={form.formState.errors.status?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="total_budget">Budget target</Label>
          <Input id="total_budget" type="number" min="0" step="50" {...form.register("total_budget")} />
          <FieldError message={form.formState.errors.total_budget?.message} />
        </div>
      </div>
      <Button type="submit" loading={pending || submitting}>
        <Save />
        {trip ? "Save changes" : "Create trip"}
      </Button>
    </form>
  );
}
