"use client";

import Image from "next/image";
import { Copy, Download, Globe2, Lock, Mail, MessageCircle, Route, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { TripDetails } from "@/lib/types";
import { getBudgetInsights } from "@/lib/budget";
import { pickCoverImage } from "@/lib/covers";
import { exportTripPdf } from "@/lib/pdf";
import { daysBetween, formatCurrency, formatDate, formatDateRange } from "@/lib/utils";

export function PublicTripView({ trip }: { trip: TripDetails }) {
  const insights = getBudgetInsights(trip);
  const coverImage = trip.cover_image || pickCoverImage(trip.title);
  const budgetRows = [
    ["Transport", trip.budget_breakdown?.transport_cost ?? 0],
    ["Accommodation", trip.budget_breakdown?.accommodation_cost ?? 0],
    ["Food", trip.budget_breakdown?.food_cost ?? 0],
    ["Activities", Math.max(trip.budget_breakdown?.activity_cost ?? 0, insights.totalActivitySpend)],
    ["Misc", trip.budget_breakdown?.misc_cost ?? 0]
  ] as const;
  const travelTips = [
    ...insights.insights.slice(0, 2),
    "Keep offline copies of bookings, IDs, and maps.",
    "Share this read-only itinerary with fellow travelers before departure."
  ];

  async function copyShareLink() {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Public share link copied.");
  }

  function openShare(target: "whatsapp" | "email") {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(`Check out this Traveloop itinerary: ${trip.title}`);
    if (target === "whatsapp") window.open(`https://wa.me/?text=${text}%20${url}`, "_blank", "noopener,noreferrer");
    else window.location.href = `mailto:?subject=${encodeURIComponent(trip.title)}&body=${text}%0A${url}`;
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="border-b border-white/10 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex size-9 items-center justify-center rounded-md bg-gradient-to-br from-indigo-glow to-cyan-glow text-white">
              <Globe2 className="size-5" />
            </span>
            Traveloop Share
          </div>
          <Badge variant="secondary" className="gap-2">
            <Lock className="size-3.5" />
            Read-only
          </Badge>
        </div>
      </header>

      <div className="container space-y-6 py-6 md:py-8">
        <section className="glass-panel overflow-hidden rounded-lg">
          <div className="relative min-h-72">
            <Image src={coverImage} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/75 to-background/20" />
            <div className="relative flex min-h-72 flex-col justify-end p-5 md:p-8">
              <div className="mb-3 flex flex-wrap gap-2">
                <Badge variant="accent" className="capitalize">
                  {trip.status}
                </Badge>
                <Badge variant="secondary">{formatCurrency(trip.total_budget)} target</Badge>
              </div>
              <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <div>
                  <h1 className="text-3xl font-semibold tracking-normal md:text-5xl">{trip.title}</h1>
                  <p className="mt-3 text-sm text-muted-foreground md:text-base">{formatDateRange(trip.start_date, trip.end_date)}</p>
                  {trip.description ? <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200/85">{trip.description}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={copyShareLink}>
                    <Copy />
                    Copy Link
                  </Button>
                  <Button variant="ghost" onClick={() => openShare("whatsapp")}>
                    <MessageCircle />
                    WhatsApp
                  </Button>
                  <Button variant="ghost" onClick={() => openShare("email")}>
                    <Mail />
                    Email
                  </Button>
                  <Button variant="outline" onClick={() => exportTripPdf(trip)}>
                    <Download />
                    Export PDF
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Metric label="Stops" value={trip.trip_stops.length.toString()} />
          <Metric label="Planned spend" value={formatCurrency(insights.plannedSpend)} />
          <Metric label="Daily average" value={formatCurrency(insights.costPerDay)} />
        </section>

        <section className="grid gap-5 xl:grid-cols-[1fr_360px]">
          <Card>
            <CardHeader>
              <CardTitle>Itinerary</CardTitle>
              <CardDescription>City-by-city timeline with activities and dates.</CardDescription>
            </CardHeader>
            <CardContent>
              {trip.trip_stops.length ? (
                <div className="space-y-4">
                  {trip.trip_stops.map((stop, index) => (
                    <div key={stop.id} className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <Badge variant="accent" className="mb-2">
                            Stop {index + 1}
                          </Badge>
                          <h2 className="text-xl font-semibold">
                            {stop.city_name}, {stop.country}
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">{formatDateRange(stop.start_date, stop.end_date)}</p>
                        </div>
                      </div>
                      <div className="mt-4 grid gap-3">
                        {stop.activities.length ? (
                          stop.activities.map((activity) => (
                            <div key={activity.id} className="rounded-lg border border-white/10 bg-background/35 p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-medium">{activity.title}</p>
                                <Badge variant="secondary">{activity.category}</Badge>
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {formatCurrency(activity.estimated_cost)} · {activity.duration} min
                              </p>
                              {activity.notes ? <p className="mt-2 text-sm text-muted-foreground">{activity.notes}</p> : null}
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">No activities listed for this stop.</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState icon={Route} title="No itinerary published yet" description="The trip owner has not added city stops." />
              )}
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Day Structure</CardTitle>
                <CardDescription>Readable daily route plan.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {trip.trip_stops.flatMap((stop) =>
                  daysBetween(stop.start_date, stop.end_date).map((date) => (
                    <div key={`${stop.id}-${date.toISOString()}`} className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
                      <p className="text-sm font-medium">{formatDate(date.toISOString())}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {stop.city_name}, {stop.country}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Budget Summary</CardTitle>
                <CardDescription>Category-level planning snapshot.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {budgetRows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.035] p-3 text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{formatCurrency(value)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="size-5 text-cyan-100" />
                  Travel Tips
                </CardTitle>
                <CardDescription>Useful context for guests viewing this itinerary.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {travelTips.map((tip) => (
                  <div key={tip} className="rounded-lg border border-white/10 bg-white/[0.035] p-3 text-sm text-muted-foreground">
                    {tip}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
