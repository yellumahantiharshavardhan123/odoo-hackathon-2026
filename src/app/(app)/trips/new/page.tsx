import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TripForm } from "@/components/trips/trip-form";

export const metadata: Metadata = {
  title: "Create Trip"
};

export default function NewTripPage() {
  return (
    <div className="mx-auto max-w-3xl pb-20 md:pb-0">
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle className="text-2xl">Create Trip</CardTitle>
          <CardDescription>Set the core travel window and budget target. You can add cities and activities next.</CardDescription>
        </CardHeader>
        <CardContent>
          <TripForm />
        </CardContent>
      </Card>
    </div>
  );
}
