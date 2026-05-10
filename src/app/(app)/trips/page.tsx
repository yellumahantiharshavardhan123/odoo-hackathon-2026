import type { Metadata } from "next";
import { TripsClient } from "@/components/trips/trips-client";
import { getTrips } from "@/lib/data/trips";

export const metadata: Metadata = {
  title: "My Trips"
};

export default async function TripsPage() {
  const trips = await getTrips();
  return <TripsClient trips={trips} />;
}
