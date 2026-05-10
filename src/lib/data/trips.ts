import { unstable_noStore as noStore } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type {
  Activity,
  BudgetBreakdown,
  DashboardSummary,
  PackingChecklistItem,
  SharedTrip,
  Trip,
  TripDetails,
  TripNote,
  TripStop
} from "@/lib/types";
import { activitySpend, plannedBudgetTotal } from "@/lib/budget";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type TripQueryClient = Awaited<ReturnType<typeof createClient>>;
type RawActivity = Activity & { estimated_cost: number | string };
type RawTripStop = Omit<TripStop, "activities"> & {
  activities?: RawActivity[];
};

type RawTripDetails = Trip & {
  total_budget: number | string;
  trip_stops?: RawTripStop[];
  budget_breakdown?: BudgetBreakdown[] | BudgetBreakdown | null;
  shared_trips?: SharedTrip[];
  packing_checklist?: PackingChecklistItem[];
  trip_notes?: TripNote[];
};

function numberize(value: number | string | null | undefined) {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeBudget(raw: BudgetBreakdown | BudgetBreakdown[] | null | undefined): BudgetBreakdown | null {
  const budget = Array.isArray(raw) ? raw[0] : raw;
  if (!budget) return null;

  return {
    ...budget,
    transport_cost: numberize(budget.transport_cost),
    accommodation_cost: numberize(budget.accommodation_cost),
    food_cost: numberize(budget.food_cost),
    activity_cost: numberize(budget.activity_cost),
    misc_cost: numberize(budget.misc_cost),
    total_cost: numberize(budget.total_cost)
  };
}

export function normalizeTrip(raw: RawTripDetails): TripDetails {
  const stops =
    raw.trip_stops
      ?.map((stop) => ({
        ...stop,
        activities:
          stop.activities?.map((activity) => ({
            ...activity,
            estimated_cost: numberize(activity.estimated_cost)
          })) ?? []
      }))
      .sort((a, b) => a.position - b.position) ?? [];

  return {
    ...raw,
    total_budget: numberize(raw.total_budget),
    trip_stops: stops,
    budget_breakdown: normalizeBudget(raw.budget_breakdown),
    shared_trips: raw.shared_trips ?? [],
    packing_checklist: raw.packing_checklist ?? [],
    trip_notes: raw.trip_notes ?? []
  };
}

function groupByKey<T>(rows: T[], getKey: (row: T) => string) {
  return rows.reduce((groups, row) => {
    const key = getKey(row);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
    return groups;
  }, new Map<string, T[]>());
}

function isMissingOptionalTableError(error: { code?: string; message?: string } | null | undefined) {
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    Boolean(error?.message?.includes("Could not find the table") || error?.message?.includes("does not exist"))
  );
}

async function hydrateTrips(supabase: TripQueryClient, trips: RawTripDetails[]) {
  if (trips.length === 0) return [];

  const tripIds = trips.map((trip) => trip.id);
  const [stopsResult, budgetsResult, sharesResult, packingResult, notesResult] = await Promise.all([
    supabase.from("trip_stops").select("*").in("trip_id", tripIds).order("position", { ascending: true }),
    supabase.from("budget_breakdown").select("*").in("trip_id", tripIds),
    supabase.from("shared_trips").select("*").in("trip_id", tripIds),
    supabase.from("packing_checklist").select("*").in("trip_id", tripIds).order("created_at", { ascending: true }),
    supabase.from("trip_notes").select("*").in("trip_id", tripIds).order("updated_at", { ascending: false })
  ]);

  if (stopsResult.error) throw new Error(stopsResult.error.message);
  if (budgetsResult.error) throw new Error(budgetsResult.error.message);
  if (sharesResult.error) throw new Error(sharesResult.error.message);
  if (packingResult.error && !isMissingOptionalTableError(packingResult.error)) throw new Error(packingResult.error.message);
  if (notesResult.error && !isMissingOptionalTableError(notesResult.error)) throw new Error(notesResult.error.message);

  const stops = (stopsResult.data ?? []) as RawTripStop[];
  const stopIds = stops.map((stop) => stop.id);
  let activitiesByStopId = new Map<string, RawActivity[]>();

  if (stopIds.length > 0) {
    const { data, error } = await supabase.from("activities").select("*").in("stop_id", stopIds).order("title");
    if (error) throw new Error(error.message);
    activitiesByStopId = groupByKey((data ?? []) as RawActivity[], (activity) => activity.stop_id);
  }

  const stopsByTripId = groupByKey(
    stops.map((stop) => ({
      ...stop,
      activities: activitiesByStopId.get(stop.id) ?? []
    })),
    (stop) => stop.trip_id
  );
  const budgetsByTripId = new Map(
    ((budgetsResult.data ?? []) as BudgetBreakdown[]).map((budget) => [budget.trip_id, budget])
  );
  const sharesByTripId = groupByKey((sharesResult.data ?? []) as SharedTrip[], (share) => share.trip_id);
  const packingByTripId = groupByKey((packingResult.error ? [] : (packingResult.data ?? [])) as PackingChecklistItem[], (item) => item.trip_id);
  const notesByTripId = groupByKey((notesResult.error ? [] : (notesResult.data ?? [])) as TripNote[], (note) => note.trip_id);

  return trips.map((trip) =>
    normalizeTrip({
      ...trip,
      trip_stops: stopsByTripId.get(trip.id) ?? [],
      budget_breakdown: budgetsByTripId.get(trip.id) ?? null,
      shared_trips: sharesByTripId.get(trip.id) ?? [],
      packing_checklist: packingByTripId.get(trip.id) ?? [],
      trip_notes: notesByTripId.get(trip.id) ?? []
    })
  );
}

export async function getRequiredUser() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  return { supabase, user };
}

export async function getTrips() {
  noStore();
  const { supabase } = await getRequiredUser();
  const { data, error } = await supabase.from("trips").select("*").order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return hydrateTrips(supabase, (data ?? []) as RawTripDetails[]);
}

export async function getTripDetails(tripId: string) {
  noStore();
  const { supabase } = await getRequiredUser();
  const { data, error } = await supabase.from("trips").select("*").eq("id", tripId).single();

  if (error || !data) notFound();
  const [trip] = await hydrateTrips(supabase, [data as RawTripDetails]);
  return trip;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const trips = await getTrips();
  const now = new Date();
  const upcomingTrips = trips.filter((trip) => new Date(trip.end_date) >= now).length;
  const totalBudget = trips.reduce((sum, trip) => sum + Number(trip.total_budget || 0), 0);
  const plannedSpend = trips.reduce(
    (sum, trip) => sum + plannedBudgetTotal(trip.budget_breakdown, activitySpend(trip.trip_stops)),
    0
  );

  return {
    totalTrips: trips.length,
    upcomingTrips,
    totalBudget,
    plannedSpend,
    recentTrips: trips.slice(0, 4)
  };
}

export async function getSharedTrip(token: string) {
  noStore();
  const admin = createAdminClient();

  if (admin) {
    const { data, error } = await admin.rpc("get_shared_trip_by_token", { token });
    if (error || !data) notFound();
    return normalizeSharedTrip(data as unknown as SharedTripPayload);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shared_trip_by_token", { token });
  if (error || !data) notFound();
  return normalizeSharedTrip(data as unknown as SharedTripPayload);
}

type SharedTripPayload = {
  share: SharedTrip;
  trip: RawTripDetails;
  budget_breakdown: BudgetBreakdown | null;
  trip_stops: RawTripDetails["trip_stops"];
};

function normalizeSharedTrip(payload: SharedTripPayload) {
  const trip = normalizeTrip({
    ...payload.trip,
    budget_breakdown: payload.budget_breakdown,
    trip_stops: payload.trip_stops,
    shared_trips: [payload.share],
    packing_checklist: [],
    trip_notes: []
  });

  return {
    share: payload.share,
    trip
  };
}
