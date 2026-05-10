import type { Metadata } from "next";
import { PublicTripView } from "@/components/trips/public-trip-view";
import { getSharedTrip } from "@/lib/data/trips";

export async function generateMetadata({
  params
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const { trip } = await getSharedTrip(token);

  return {
    title: `${trip.title} shared itinerary`,
    description: trip.description || "Shared Traveloop itinerary",
    openGraph: {
      title: trip.title,
      description: trip.description || "Shared Traveloop itinerary",
      images: trip.cover_image ? [trip.cover_image] : []
    }
  };
}

export default async function SharePage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const { trip } = await getSharedTrip(token);
  return <PublicTripView trip={trip} />;
}
