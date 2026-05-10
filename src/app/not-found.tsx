import Link from "next/link";
import { MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Card className="max-w-lg">
        <CardHeader>
          <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
            <MapPinned className="size-5" />
          </div>
          <CardTitle>Trip not found</CardTitle>
          <CardDescription>The itinerary may be private, deleted, or the share link may be incorrect.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
