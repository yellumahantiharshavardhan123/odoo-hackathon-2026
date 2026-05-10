"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CalendarClock, DollarSign, Plane, Plus, Sparkles } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import type { DashboardSummary } from "@/lib/types";
import { activitySpend, plannedBudgetTotal } from "@/lib/budget";
import { formatCurrency, formatDateRange } from "@/lib/utils";

export function DashboardView({ summary, name }: { summary: DashboardSummary; name: string }) {
  const budgetUsage = summary.totalBudget > 0 ? (summary.plannedSpend / summary.totalBudget) * 100 : 0;
  const chartData = summary.recentTrips.map((trip) => ({
    name: trip.title.length > 14 ? `${trip.title.slice(0, 14)}...` : trip.title,
    budget: Number(trip.total_budget || 0),
    spend: plannedBudgetTotal(trip.budget_breakdown, activitySpend(trip.trip_stops))
  }));

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-panel overflow-hidden rounded-lg p-5 md:p-7"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100">
              <Sparkles className="size-3.5" />
              AI powered travel planning
            </div>
            <h1 className="text-3xl font-semibold tracking-normal md:text-4xl">Welcome back, {name}</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground md:text-base">
              Build multi-city itineraries, track budgets, and turn rough travel ideas into polished plans.
            </p>
          </div>
          <Button asChild size="lg" variant="accent">
            <Link href="/trips/new">
              <Plus />
              Create Trip
            </Link>
          </Button>
        </div>
      </motion.section>

      <section className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Plane} label="Total trips" value={summary.totalTrips.toString()} />
        <StatCard icon={CalendarClock} label="Upcoming trips" value={summary.upcomingTrips.toString()} />
        <StatCard icon={DollarSign} label="Budget target" value={formatCurrency(summary.totalBudget)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle>Budget Summary</CardTitle>
            <CardDescription>Planned spend across your active travel board.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">Planned spend</p>
                <p className="text-3xl font-semibold">{formatCurrency(summary.plannedSpend)}</p>
              </div>
              <p className="text-sm text-muted-foreground">{Math.round(budgetUsage)}% of target</p>
            </div>
            <Progress value={budgetUsage} />
            <div className="h-64">
              {chartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.04)" }}
                      contentStyle={{
                        background: "#101827",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: 8
                      }}
                    />
                    <Bar dataKey="budget" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="spend" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={DollarSign} title="No budget data yet" description="Create a trip to start tracking spend." />
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Trips</CardTitle>
            <CardDescription>Your latest planning loops.</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.recentTrips.length ? (
              <div className="space-y-3">
                {summary.recentTrips.map((trip) => (
                  <Link
                    key={trip.id}
                    href={`/trips/${trip.id}`}
                    className="group block rounded-lg border border-white/10 bg-white/[0.04] p-4 transition hover:border-cyan-300/30 hover:bg-white/[0.07]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{trip.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDateRange(trip.start_date, trip.end_date)}</p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-cyan-100" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Plane}
                title="No trips yet"
                description="Create your first trip and Traveloop will organize the rest."
                action={
                  <Button asChild>
                    <Link href="/trips/new">
                      <Plus />
                      Create Trip
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card>
        <CardContent className="flex items-center gap-4 p-5">
          <div className="flex size-11 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
            <Icon className="size-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-semibold">{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
