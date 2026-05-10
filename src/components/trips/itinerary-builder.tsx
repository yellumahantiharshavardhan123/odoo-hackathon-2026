"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GripVertical, List, MapPin, Plus, Route, Trash2, Edit3 } from "lucide-react";
import { toast } from "sonner";
import { ActivityForm } from "@/components/trips/activity-form";
import { ActivityItem } from "@/components/trips/activity-item";
import { StopForm } from "@/components/trips/stop-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { TripDetails, TripStop } from "@/lib/types";
import { deleteStopAction, reorderStopsAction } from "@/lib/actions/trips";
import { daysBetween, formatDate, formatDateRange } from "@/lib/utils";
import { useTripUiStore } from "@/stores/trip-ui-store";

export function ItineraryBuilder({ trip }: { trip: TripDetails }) {
  const [stops, setStops] = useState(trip.trip_stops);
  const [showAddCity, setShowAddCity] = useState(trip.trip_stops.length === 0);
  const [pending, startTransition] = useTransition();
  const { itineraryView, setItineraryView } = useTripUiStore();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  useEffect(() => {
    setStops(trip.trip_stops);
  }, [trip.trip_stops]);

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = stops.findIndex((stop) => stop.id === active.id);
    const newIndex = stops.findIndex((stop) => stop.id === over.id);
    const nextStops = arrayMove(stops, oldIndex, newIndex).map((stop, position) => ({ ...stop, position }));
    setStops(nextStops);

    startTransition(async () => {
      const result = await reorderStopsAction(
        trip.id,
        nextStops.map((stop) => stop.id)
      );
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="space-y-4">
        <Card>
          <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Itinerary Builder</CardTitle>
              <CardDescription>Add cities, reorder the route, and attach day-ready activities.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant={itineraryView === "timeline" ? "default" : "outline"} size="sm" onClick={() => setItineraryView("timeline")}>
                <Route />
                Timeline
              </Button>
              <Button variant={itineraryView === "list" ? "default" : "outline"} size="sm" onClick={() => setItineraryView("list")}>
                <List />
                List
              </Button>
              <Button variant="accent" size="sm" onClick={() => setShowAddCity((value) => !value)}>
                <Plus />
                City
              </Button>
            </div>
          </CardHeader>
          {showAddCity ? (
            <CardContent>
              <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
                <StopForm tripId={trip.id} onSaved={() => setShowAddCity(false)} />
              </div>
            </CardContent>
          ) : null}
        </Card>

        {stops.length ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={stops.map((stop) => stop.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-4">
                {stops.map((stop, index) => (
                  <SortableStopCard key={stop.id} stop={stop} tripId={trip.id} index={index} disabled={pending} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          <EmptyState
            icon={MapPin}
            title="No city stops yet"
            description="Add the first city to start building a route and unlock activity planning."
            action={
              <Button onClick={() => setShowAddCity(true)}>
                <Plus />
                Add City
              </Button>
            }
          />
        )}
      </section>
      <ItineraryPreview trip={trip} view={itineraryView} />
    </div>
  );
}

function SortableStopCard({
  stop,
  tripId,
  index,
  disabled
}: {
  stop: TripStop;
  tripId: string;
  index: number;
  disabled: boolean;
}) {
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stop.id, disabled });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  function handleDelete() {
    const confirmed = window.confirm(`Remove ${stop.city_name} and all its activities?`);
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteStopAction(stop.id, tripId);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "relative z-20 opacity-80" : ""}>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-3">
              <button
                className="mt-1 flex size-9 cursor-grab items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-muted-foreground active:cursor-grabbing"
                aria-label="Drag city"
                {...attributes}
                {...listeners}
              >
                <GripVertical className="size-4" />
              </button>
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="accent">Stop {index + 1}</Badge>
                  <Badge variant="secondary">{stop.activities.length} activities</Badge>
                </div>
                <CardTitle className="text-xl">
                  {stop.city_name}, {stop.country}
                </CardTitle>
                <CardDescription>{formatDateRange(stop.start_date, stop.end_date)}</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="icon" variant="ghost" aria-label="Edit city" onClick={() => setEditing((value) => !value)}>
                <Edit3 />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Delete city" loading={pending} onClick={handleDelete}>
                <Trash2 />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {editing ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
              <StopForm tripId={tripId} stop={stop} onSaved={() => setEditing(false)} />
            </div>
          ) : null}

          <div className="space-y-3">
            {stop.activities.length ? (
              stop.activities.map((activity) => <ActivityItem key={activity.id} activity={activity} tripId={tripId} />)
            ) : (
              <div className="rounded-lg border border-dashed border-white/15 p-5 text-sm text-muted-foreground">
                No activities yet for this city.
              </div>
            )}
          </div>

          {showActivityForm ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
              <ActivityForm tripId={tripId} stopId={stop.id} onSaved={() => setShowActivityForm(false)} />
            </div>
          ) : null}

          <Button variant="outline" size="sm" onClick={() => setShowActivityForm((value) => !value)}>
            <Plus />
            Activity
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ItineraryPreview({ trip, view }: { trip: TripDetails; view: "timeline" | "list" }) {
  const dayItems = useMemo(() => {
    return trip.trip_stops.flatMap((stop) => {
      const days = daysBetween(stop.start_date, stop.end_date);
      return days.map((date, dayIndex) => ({
        key: `${stop.id}-${date.toISOString()}`,
        date,
        stop,
        activities: stop.activities.filter((_, activityIndex) => activityIndex % Math.max(days.length, 1) === dayIndex)
      }));
    });
  }, [trip.trip_stops]);

  return (
    <aside className="space-y-4">
      <Card className="sticky top-24">
        <CardHeader>
          <CardTitle>{view === "timeline" ? "Timeline View" : "Day List"}</CardTitle>
          <CardDescription>Readable demo view of dates, cities, costs, and activities.</CardDescription>
        </CardHeader>
        <CardContent>
          {dayItems.length ? (
            <div className={view === "timeline" ? "relative space-y-4 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-white/10" : "space-y-3"}>
              {dayItems.map((item, index) => (
                <div key={item.key} className="relative flex gap-3">
                  {view === "timeline" ? (
                    <div className="relative z-10 mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-cyan-300/30 bg-background text-xs text-cyan-100">
                      {index + 1}
                    </div>
                  ) : (
                    <CalendarDays className="mt-1 size-4 shrink-0 text-cyan-100" />
                  )}
                  <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.035] p-3">
                    <p className="text-sm font-medium">{formatDate(item.date.toISOString())}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.stop.city_name}, {item.stop.country}
                    </p>
                    {item.activities.length ? (
                      <ul className="mt-3 space-y-2">
                        {item.activities.map((activity) => (
                          <li key={activity.id} className="text-xs text-muted-foreground">
                            <span className="text-foreground">{activity.title}</span> · {activity.category}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs text-muted-foreground">Open time for transport, rest, or discovery.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarDays} title="Timeline is waiting" description="Add city dates to see day-wise structure." />
          )}
        </CardContent>
      </Card>
    </aside>
  );
}
