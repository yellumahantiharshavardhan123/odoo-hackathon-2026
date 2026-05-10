import type { Metadata } from "next";
import { TripWorkspace } from "@/components/trips/trip-workspace";
import { getTripDetails } from "@/lib/data/trips";

export async function generateMetadata({
  params
}: {
  params: Promise<{ tripId: string }>;
}): Promise<Metadata> {
  const { tripId } = await params;
  const trip = await getTripDetails(tripId);
  return {
    title: trip.title,
    description: trip.description || "Traveloop itinerary"
  };
}

export default async function TripDetailsPage({
  params
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const trip = await getTripDetails(tripId);
  return <TripWorkspace trip={trip} />;
}
