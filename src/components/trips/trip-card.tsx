"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, Edit3, ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TripForm } from "@/components/trips/trip-form";
import type { TripDetails } from "@/lib/types";
import { deleteTripAction } from "@/lib/actions/trips";
import { activitySpend, plannedBudgetTotal } from "@/lib/budget";
import { pickCoverImage } from "@/lib/covers";
import { formatCurrency, formatDateRange } from "@/lib/utils";

export function TripCard({ trip }: { trip: TripDetails }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const spend = plannedBudgetTotal(trip.budget_breakdown, activitySpend(trip.trip_stops));
  const coverImage = trip.cover_image || pickCoverImage(trip.title);

  function handleDelete() {
    const confirmed = window.confirm(`Delete "${trip.title}"? This removes stops, activities, budgets, and share links.`);
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteTripAction(trip.id);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card className="overflow-hidden">
        <div className="relative h-44">
          <Image
            src={coverImage}
            alt=""
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
            <div>
              <Badge variant="accent" className="mb-2 capitalize">
                {trip.status}
              </Badge>
              <h3 className="line-clamp-2 text-xl font-semibold">{trip.title}</h3>
            </div>
          </div>
        </div>
        <CardContent className="space-y-4 p-5">
          <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
            {trip.description || "No description added yet."}
          </p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md border border-white/10 bg-white/[0.04] p-3">
              <p className="mb-1 flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="size-4" />
                Dates
              </p>
              <p className="text-xs">{formatDateRange(trip.start_date, trip.end_date)}</p>
            </div>
            <div className="rounded-md border border-white/10 bg-white/[0.04] p-3">
              <p className="mb-1 text-muted-foreground">Planned spend</p>
              <p>{formatCurrency(spend)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm">
              <Link href={`/trips/${trip.id}`}>
                <ExternalLink />
                Open
              </Link>
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing((value) => !value)}>
              <Edit3 />
              Edit
            </Button>
            <Button size="sm" variant="destructive" loading={pending} onClick={handleDelete}>
              <Trash2 />
              Delete
            </Button>
          </div>
          {editing ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
              <TripForm trip={trip} onSaved={() => setEditing(false)} />
            </div>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}
