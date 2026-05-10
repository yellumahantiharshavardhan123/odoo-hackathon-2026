"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { DollarSign, PieChart as PieIcon, Save, TrendingUp } from "lucide-react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { toast } from "sonner";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import type { TripDetails } from "@/lib/types";
import { getBudgetInsights } from "@/lib/budget";
import { updateBudgetAction } from "@/lib/actions/trips";
import { budgetSchema, type BudgetInput } from "@/lib/schemas";
import { daysBetween, formatCurrency, formatDate } from "@/lib/utils";
import type { z } from "zod";

const chartColors = ["#4F46E5", "#06B6D4", "#22C55E", "#F59E0B", "#F43F5E"];
type BudgetFormValues = z.input<typeof budgetSchema>;

export function BudgetPanel({ trip }: { trip: TripDetails }) {
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);
  const budget = trip.budget_breakdown;
  const insights = getBudgetInsights(trip);
  const usage = insights.totalBudget > 0 ? (insights.plannedSpend / insights.totalBudget) * 100 : 0;

  const form = useForm<BudgetFormValues, unknown, BudgetInput>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      transport_cost: budget?.transport_cost ?? 0,
      accommodation_cost: budget?.accommodation_cost ?? 0,
      food_cost: budget?.food_cost ?? 0,
      activity_cost: Math.max(budget?.activity_cost ?? 0, insights.totalActivitySpend),
      misc_cost: budget?.misc_cost ?? 0
    }
  });

  const breakdownData = [
    { name: "Transport", value: Number(form.watch("transport_cost") || 0) },
    { name: "Stay", value: Number(form.watch("accommodation_cost") || 0) },
    { name: "Food", value: Number(form.watch("food_cost") || 0) },
    { name: "Activities", value: Math.max(Number(form.watch("activity_cost") || 0), insights.totalActivitySpend) },
    { name: "Misc", value: Number(form.watch("misc_cost") || 0) }
  ].filter((item) => item.value > 0);
  const dayWiseData = trip.trip_stops.flatMap((stop) => {
    const dates = daysBetween(stop.start_date, stop.end_date);
    const totalStopCost = stop.activities.reduce((sum, activity) => sum + Number(activity.estimated_cost || 0), 0);
    const dailyCost = dates.length ? Math.round(totalStopCost / dates.length) : totalStopCost;

    return dates.map((date) => ({
      day: formatDate(date.toISOString(), "Day"),
      city: stop.city_name,
      cost: dailyCost
    }));
  });

  function onSubmit(values: BudgetInput) {
    setSubmitting(true);
    startTransition(async () => {
      const result = await updateBudgetAction(trip.id, {
        ...values,
        activity_cost: Math.max(values.activity_cost, insights.totalActivitySpend)
      });
      setSubmitting(false);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Budget Controls</CardTitle>
            <CardDescription>Set planned category spend. Activity spend is auto-protected from itinerary data.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <BudgetField label="Transport" id="transport_cost" register={form.register("transport_cost")} error={form.formState.errors.transport_cost?.message} />
              <BudgetField label="Accommodation" id="accommodation_cost" register={form.register("accommodation_cost")} error={form.formState.errors.accommodation_cost?.message} />
              <BudgetField label="Food" id="food_cost" register={form.register("food_cost")} error={form.formState.errors.food_cost?.message} />
              <BudgetField label="Activities" id="activity_cost" register={form.register("activity_cost")} error={form.formState.errors.activity_cost?.message} helper={`Itinerary activities total ${formatCurrency(insights.totalActivitySpend)}`} />
              <BudgetField label="Misc" id="misc_cost" register={form.register("misc_cost")} error={form.formState.errors.misc_cost?.message} />
              <Button type="submit" loading={pending || submitting}>
                <Save />
                Save budget
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3">
          <MetricCard icon={DollarSign} label="Target" value={formatCurrency(insights.totalBudget)} />
          <MetricCard icon={TrendingUp} label="Planned" value={formatCurrency(insights.plannedSpend)} />
          <MetricCard icon={PieIcon} label="Per day" value={formatCurrency(insights.costPerDay)} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Smart Breakdown</CardTitle>
            <CardDescription>Usage, category distribution, and city-level activity spend.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-muted-foreground">Budget usage</span>
                <span>{Math.round(usage)}%</span>
              </div>
              <Progress value={usage} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="h-64 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                {breakdownData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={breakdownData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={3}>
                        {breakdownData.map((entry, index) => (
                          <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "#101827",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: 8
                        }}
                        formatter={(value) => formatCurrency(Number(value))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted-foreground">No budget values yet.</div>
                )}
              </div>
              <div className="h-64 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                {dayWiseData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dayWiseData}>
                      <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={{
                          background: "#101827",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: 8
                        }}
                        formatter={(value) => formatCurrency(Number(value))}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.city ?? "Day"}
                      />
                      <Bar dataKey="cost" fill="#22C55E" radius={[6, 6, 0, 0]} animationDuration={700} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted-foreground">Add dated city stops to see day-wise spend.</div>
                )}
              </div>
            </div>
            <div className="h-64 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                {insights.cityCosts.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={insights.cityCosts}>
                      <XAxis dataKey="city" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={{
                          background: "#101827",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: 8
                        }}
                        formatter={(value) => formatCurrency(Number(value))}
                      />
                      <Bar dataKey="cost" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted-foreground">Add activities to compare cities.</div>
                )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Smart Budget Insights</CardTitle>
            <CardDescription>Simple intelligence based on your itinerary and budget.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {insights.insights.map((insight) => (
                <div key={insight} className="rounded-lg border border-white/10 bg-white/[0.04] p-4 text-sm text-muted-foreground">
                  {insight}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function BudgetField({
  id,
  label,
  register,
  error,
  helper
}: {
  id: keyof BudgetInput;
  label: string;
  register: UseFormRegisterReturn;
  error?: string;
  helper?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min="0" step="10" {...register} />
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
      <FieldError message={error} />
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
      <CardContent className="p-4">
        <Icon className="mb-3 size-5 text-cyan-100" />
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
