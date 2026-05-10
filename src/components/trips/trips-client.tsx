"use client";

import Link from "next/link";
import { Search, SlidersHorizontal, Plus, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { TripCard } from "@/components/trips/trip-card";
import { useTripUiStore } from "@/stores/trip-ui-store";
import type { TripDetails, TripStatus } from "@/lib/types";
import { tripStatuses } from "@/lib/schemas";

export function TripsClient({ trips }: { trips: TripDetails[] }) {
  const { tripFilter, tripSearch, setTripFilter, setTripSearch } = useTripUiStore();

  const filteredTrips = trips.filter((trip) => {
    const matchesStatus = tripFilter === "all" || trip.status === tripFilter;
    const text = `${trip.title} ${trip.description ?? ""}`.toLowerCase();
    return matchesStatus && text.includes(tripSearch.toLowerCase());
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">My Trips</h1>
          <p className="mt-2 text-sm text-muted-foreground">Search, edit, and open your active travel plans.</p>
        </div>
        <Button asChild variant="accent">
          <Link href="/trips/new">
            <Plus />
            New Trip
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 rounded-lg border border-white/10 bg-white/[0.04] p-3 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search trips" value={tripSearch} onChange={(event) => setTripSearch(event.target.value)} />
        </div>
        <div className="relative">
          <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
          <NativeSelect className="pl-9" value={tripFilter} onChange={(event) => setTripFilter(event.target.value)}>
            <option value="all">All statuses</option>
            {tripStatuses.map((status: TripStatus) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {filteredTrips.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTrips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Plane}
          title={trips.length ? "No trips match your filters" : "Your travel board is empty"}
          description={
            trips.length
              ? "Try another search term or status filter."
              : "Create a trip, add cities, and let the AI help you plan the loop."
          }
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
    </div>
  );
}
