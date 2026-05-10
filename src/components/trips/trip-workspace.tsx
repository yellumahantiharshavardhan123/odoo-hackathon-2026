"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bot, Download, PackageCheck, PieChart, Route, Settings, StickyNote } from "lucide-react";
import { AiGenerator } from "@/components/trips/ai-generator";
import { BudgetPanel } from "@/components/trips/budget-panel";
import { ItineraryBuilder } from "@/components/trips/itinerary-builder";
import { PackingChecklist } from "@/components/trips/packing-checklist";
import { ShareButton } from "@/components/trips/share-button";
import { TripNotes } from "@/components/trips/trip-notes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { TripDetails } from "@/lib/types";
import { pickCoverImage } from "@/lib/covers";
import { exportTripPdf } from "@/lib/pdf";
import { formatCurrency, formatDateRange } from "@/lib/utils";

type Tab = "itinerary" | "budget" | "packing" | "notes" | "ai";

export function TripWorkspace({ trip }: { trip: TripDetails }) {
  const [tab, setTab] = useState<Tab>("itinerary");
  const shareToken = trip.shared_trips?.[0]?.public_token;
  const coverImage = trip.cover_image || pickCoverImage(trip.title);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <section className="glass-panel overflow-hidden rounded-lg">
        <div className="relative min-h-64">
          <Image src={coverImage} alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/78 to-background/25" />
          <div className="relative flex min-h-64 flex-col justify-end p-5 md:p-7">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge variant="accent" className="capitalize">
                {trip.status}
              </Badge>
              <Badge variant="secondary">{formatCurrency(trip.total_budget)} target</Badge>
            </div>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <h1 className="text-3xl font-semibold tracking-normal md:text-5xl">{trip.title}</h1>
                <p className="mt-3 text-sm text-muted-foreground md:text-base">{formatDateRange(trip.start_date, trip.end_date)}</p>
                {trip.description ? <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200/85">{trip.description}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <ShareButton tripId={trip.id} token={shareToken} />
                <Button variant="outline" onClick={() => exportTripPdf(trip)}>
                  <Download />
                  PDF
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/trips">
                    <Settings />
                    Manage
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto rounded-lg border border-white/10 bg-white/[0.04] p-2">
        <TabButton active={tab === "itinerary"} onClick={() => setTab("itinerary")} icon={Route} label="Itinerary" />
        <TabButton active={tab === "budget"} onClick={() => setTab("budget")} icon={PieChart} label="Budget" />
        <TabButton active={tab === "packing"} onClick={() => setTab("packing")} icon={PackageCheck} label="Packing Checklist" />
        <TabButton active={tab === "notes"} onClick={() => setTab("notes")} icon={StickyNote} label="Notes" />
        <TabButton active={tab === "ai"} onClick={() => setTab("ai")} icon={Bot} label="AI Generator" />
      </div>

      {tab === "itinerary" ? <ItineraryBuilder trip={trip} /> : null}
      {tab === "budget" ? <BudgetPanel trip={trip} /> : null}
      {tab === "packing" ? <PackingChecklist tripId={trip.id} items={trip.packing_checklist} /> : null}
      {tab === "notes" ? <TripNotes tripId={trip.id} notes={trip.trip_notes} /> : null}
      {tab === "ai" ? <AiGenerator trip={trip} /> : null}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`focus-ring inline-flex h-10 min-w-fit items-center gap-2 rounded-md px-4 text-sm font-medium transition ${
        active ? "bg-primary text-white shadow-glow" : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
      }`}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}
