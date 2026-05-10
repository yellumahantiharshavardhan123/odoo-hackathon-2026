"use client";

import { useMemo, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Brain, CheckCircle2, Loader2, Sparkles, Wand2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { AiGeneratedPlan, TripDetails } from "@/lib/types";
import { applyAiPlanAction } from "@/lib/actions/trips";
import { aiRequestSchema, moods, type AiRequestInput } from "@/lib/schemas";
import { formatCurrency, tripDayCount } from "@/lib/utils";
import type { z } from "zod";

type AiFormValues = z.input<typeof aiRequestSchema>;

export function AiGenerator({ trip }: { trip: TripDetails }) {
  const [plan, setPlan] = useState<AiGeneratedPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();
  const defaultDestination = useMemo(
    () => trip.trip_stops.map((stop) => stop.city_name).join(", ") || trip.title,
    [trip.title, trip.trip_stops]
  );

  const form = useForm<AiFormValues, unknown, AiRequestInput>({
    resolver: zodResolver(aiRequestSchema),
    defaultValues: {
      tripId: trip.id,
      destination: defaultDestination,
      budget: trip.total_budget || 1500,
      mood: "Adventure",
      numberOfDays: tripDayCount(trip.start_date, trip.end_date)
    }
  });

  async function onSubmit(values: AiRequestInput) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });

      const payload = (await response.json()) as { plan?: AiGeneratedPlan; error?: string };
      if (!response.ok || !payload.plan) {
        throw new Error(payload.error || "Could not generate a plan.");
      }

      setPlan(payload.plan);
      toast.success("AI plan generated.");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "AI generation failed.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  function applyPlan() {
    if (!plan) return;
    startTransition(async () => {
      const result = await applyAiPlanAction(trip.id, plan);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card className="h-fit">
        <CardHeader>
          <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-accent/15 text-cyan-100">
            <Brain className="size-5" />
          </div>
          <CardTitle>AI Itinerary Generator</CardTitle>
          <CardDescription>Generate a mood-aware, budget-sensitive plan and apply it to this trip.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="destination">Destination</Label>
              <Input id="destination" {...form.register("destination")} />
              <FieldError message={form.formState.errors.destination?.message} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="budget">Budget</Label>
                <Input id="budget" type="number" min="0" step="50" {...form.register("budget")} />
                <FieldError message={form.formState.errors.budget?.message} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="numberOfDays">Days</Label>
                <Input id="numberOfDays" type="number" min="1" max="21" {...form.register("numberOfDays")} />
                <FieldError message={form.formState.errors.numberOfDays?.message} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mood">Mood</Label>
              <NativeSelect id="mood" {...form.register("mood")}>
                {moods.map((mood) => (
                  <option key={mood} value={mood}>
                    {mood}
                  </option>
                ))}
              </NativeSelect>
              <FieldError message={form.formState.errors.mood?.message} />
            </div>
            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
              Generate AI Plan
            </Button>
          </form>
          {error ? (
            <div className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-100">
              {error}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Generated Plan</CardTitle>
          <CardDescription>Review the structure before applying it to your itinerary.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 text-center text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-cyan-100" />
              Building a structured travel plan...
            </div>
          ) : plan ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-white/10 bg-white/[0.04] p-5">
                <div className="mb-3 flex flex-wrap gap-2">
                  <Badge variant="accent">{plan.mood}</Badge>
                  <Badge variant="secondary">{plan.numberOfDays} days</Badge>
                  <Badge variant="secondary">{formatCurrency(plan.budget)}</Badge>
                </div>
                <h3 className="text-xl font-semibold">{plan.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{plan.summary}</p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {plan.suggestedStops.map((stop) => (
                  <div key={`${stop.city}-${stop.country}`} className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
                    <p className="font-medium">
                      {stop.city}, {stop.country}
                    </p>
                    <p className="mt-1 text-xs text-cyan-100">{stop.days} day stop</p>
                    <p className="mt-3 text-sm text-muted-foreground">{stop.rationale}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                {plan.days.map((day) => (
                  <div key={day.day} className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm text-muted-foreground">Day {day.day}</p>
                        <p className="font-medium">
                          {day.city} · {day.theme}
                        </p>
                      </div>
                      <Badge variant="secondary">{formatCurrency(day.estimatedDailyCost)}</Badge>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {day.activities.map((activity) => (
                        <li key={`${day.day}-${activity.title}`} className="text-sm text-muted-foreground">
                          <span className="text-foreground">{activity.title}</span> · {activity.category} ·{" "}
                          {formatCurrency(activity.estimatedCost)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
                <p className="mb-3 font-medium">Travel tips</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {plan.travelTips.map((tip) => (
                    <li key={tip} className="flex gap-2">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-100" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              <Button onClick={applyPlan} loading={pending}>
                <Sparkles />
                Apply to itinerary
              </Button>
            </div>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-center">
              <Sparkles className="size-8 text-cyan-100" />
              <p className="font-medium">No AI plan generated yet</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Choose a destination, budget, mood, and trip length. The output will be saved to this trip.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
