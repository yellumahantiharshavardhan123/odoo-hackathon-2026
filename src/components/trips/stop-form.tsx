"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TripStop } from "@/lib/types";
import { createStopAction, updateStopAction } from "@/lib/actions/trips";
import { stopSchema, type StopInput } from "@/lib/schemas";

export function StopForm({
  tripId,
  stop,
  onSaved
}: {
  tripId: string;
  stop?: TripStop;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<StopInput>({
    resolver: zodResolver(stopSchema),
    defaultValues: {
      city_name: stop?.city_name ?? "",
      country: stop?.country ?? "",
      start_date: stop?.start_date ?? "",
      end_date: stop?.end_date ?? ""
    }
  });

  function onSubmit(values: StopInput) {
    setSubmitting(true);
    startTransition(async () => {
      const result = stop ? await updateStopAction(stop.id, tripId, values) : await createStopAction(tripId, values);
      setSubmitting(false);
      if (result.ok) {
        toast.success(result.message);
        form.reset(stop ? values : { city_name: "", country: "", start_date: "", end_date: "" });
        onSaved?.();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${stop?.id ?? "new"}-city`}>City</Label>
          <Input id={`${stop?.id ?? "new"}-city`} placeholder="Kyoto" {...form.register("city_name")} />
          <FieldError message={form.formState.errors.city_name?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${stop?.id ?? "new"}-country`}>Country</Label>
          <Input id={`${stop?.id ?? "new"}-country`} placeholder="Japan" {...form.register("country")} />
          <FieldError message={form.formState.errors.country?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${stop?.id ?? "new"}-start`}>Start date</Label>
          <Input id={`${stop?.id ?? "new"}-start`} type="date" {...form.register("start_date")} />
          <FieldError message={form.formState.errors.start_date?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${stop?.id ?? "new"}-end`}>End date</Label>
          <Input id={`${stop?.id ?? "new"}-end`} type="date" {...form.register("end_date")} />
          <FieldError message={form.formState.errors.end_date?.message} />
        </div>
      </div>
      <Button type="submit" variant={stop ? "default" : "accent"} loading={pending || submitting}>
        {stop ? <Save /> : <MapPin />}
        {stop ? "Save city" : "Add city"}
      </Button>
    </form>
  );
}
