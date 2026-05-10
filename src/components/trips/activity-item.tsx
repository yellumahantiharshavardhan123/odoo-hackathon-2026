"use client";

import { useState, useTransition } from "react";
import { Clock, Edit3, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ActivityForm } from "@/components/trips/activity-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/lib/types";
import { deleteActivityAction } from "@/lib/actions/trips";
import { formatCurrency } from "@/lib/utils";

export function ActivityItem({ activity, tripId }: { activity: Activity; tripId: string }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    const confirmed = window.confirm(`Remove "${activity.title}"?`);
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteActivityAction(activity.id, tripId);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-medium">{activity.title}</h4>
            <Badge variant="secondary">{activity.category}</Badge>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>{formatCurrency(activity.estimated_cost)}</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" />
              {activity.duration} min
            </span>
          </div>
          {activity.notes ? <p className="mt-3 text-sm leading-6 text-muted-foreground">{activity.notes}</p> : null}
        </div>
        <div className="flex gap-2">
          <Button size="icon" variant="ghost" aria-label="Edit activity" onClick={() => setEditing((value) => !value)}>
            <Edit3 />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Delete activity" loading={pending} onClick={handleDelete}>
            <Trash2 />
          </Button>
        </div>
      </div>
      {editing ? (
        <div className="mt-4 rounded-lg border border-white/10 bg-background/50 p-4">
          <ActivityForm activity={activity} tripId={tripId} stopId={activity.stop_id} onSaved={() => setEditing(false)} />
        </div>
      ) : null}
    </div>
  );
}
