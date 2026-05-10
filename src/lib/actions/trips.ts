"use server";

import { addDays, formatISO } from "date-fns";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult, AiGeneratedPlan } from "@/lib/types";
import {
  activitySchema,
  aiRequestSchema,
  budgetSchema,
  packingItemSchema,
  profileSchema,
  stopSchema,
  tripNoteSchema,
  tripSchema,
  type ActivityInput,
  type BudgetInput,
  type PackingItemInput,
  type ProfileInput,
  type StopInput,
  type TripNoteInput,
  type TripInput
} from "@/lib/schemas";
import { absoluteUrl } from "@/lib/utils";
import { pickCoverImage } from "@/lib/covers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function getActionContext(): Promise<ActionResult<{ supabase: Awaited<ReturnType<typeof createClient>>; userId: string }>> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) return { ok: false, message: "You must be signed in." };

    const { error: profileError } = await supabase.from("users").upsert({
      id: user.id,
      name: user.user_metadata?.name || user.email?.split("@")[0] || "Traveler",
      email: user.email || "",
      avatar: user.user_metadata?.avatar_url || null
    });

    if (profileError) return { ok: false, message: profileError.message };

    return { ok: true, message: "Ready", data: { supabase, userId: user.id } };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Backend is not configured correctly."
    };
  }
}

function parseServerInput<T>(schema: z.ZodType<T>, input: unknown): ActionResult<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid input."
    };
  }

  return { ok: true, message: "Valid", data: parsed.data };
}

function actionFailure<T = unknown>(message: string): ActionResult<T> {
  return { ok: false, message };
}

async function getTripWriteContext(tripId: string): Promise<ActionResult<{ supabase: Awaited<ReturnType<typeof createClient>>; userId: string }>> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("trips").select("id").eq("id", tripId).single();
  if (error) return actionFailure("Trip was not found or is not accessible.");

  return ctx;
}

function writableClient(supabase: Awaited<ReturnType<typeof createClient>>) {
  return createAdminClient() ?? supabase;
}

export async function createTripAction(input: TripInput): Promise<ActionResult<{ tripId: string }>> {
  const parsed = parseServerInput(tripSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { supabase, userId } = ctx.data;
  const { data, error } = await supabase
    .from("trips")
    .insert({
      ...parsed.data,
      description: parsed.data.description || null,
      user_id: userId,
      cover_image: pickCoverImage(parsed.data.title)
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  const budgetClient = createAdminClient() ?? supabase;
  const { error: budgetError } = await budgetClient.from("budget_breakdown").insert({ trip_id: data.id });
  if (budgetError) {
    console.warn("Could not create starter budget row:", budgetError.message);
  }

  revalidatePath("/dashboard");
  revalidatePath("/trips");

  return { ok: true, message: "Trip created.", data: { tripId: data.id } };
}

export async function updateTripAction(tripId: string, input: TripInput): Promise<ActionResult> {
  const parsed = parseServerInput(tripSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase
    .from("trips")
    .update({
      ...parsed.data,
      description: parsed.data.description || null
    })
    .eq("id", tripId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard");
  revalidatePath("/trips");
  revalidatePath(`/trips/${tripId}`);

  return { ok: true, message: "Trip updated." };
}

export async function deleteTripAction(tripId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("trips").delete().eq("id", tripId);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/trips");
  return { ok: true, message: "Trip deleted." };
}

export async function createStopAction(tripId: string, input: StopInput): Promise<ActionResult> {
  const parsed = parseServerInput(stopSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { supabase } = ctx.data;
  const { data: stops } = await supabase.from("trip_stops").select("position").eq("trip_id", tripId);
  const nextPosition = (stops ?? []).reduce((max, stop) => Math.max(max, Number(stop.position || 0)), -1) + 1;
  const { error } = await supabase.from("trip_stops").insert({
    ...parsed.data,
    trip_id: tripId,
    position: nextPosition
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "City added." };
}

export async function updateStopAction(stopId: string, tripId: string, input: StopInput): Promise<ActionResult> {
  const parsed = parseServerInput(stopSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("trip_stops").update(parsed.data).eq("id", stopId);
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "City updated." };
}

export async function deleteStopAction(stopId: string, tripId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("trip_stops").delete().eq("id", stopId);
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "City removed." };
}

export async function reorderStopsAction(tripId: string, orderedStopIds: string[]): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const updates = orderedStopIds.map((id, position) =>
    ctx.data!.supabase.from("trip_stops").update({ position }).eq("id", id).eq("trip_id", tripId)
  );
  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);
  if (failed?.error) return { ok: false, message: failed.error.message };

  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Timeline reordered." };
}

export async function createActivityAction(stopId: string, tripId: string, input: ActivityInput): Promise<ActionResult> {
  const parsed = parseServerInput(activitySchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("activities").insert({
    ...parsed.data,
    notes: parsed.data.notes || null,
    stop_id: stopId
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Activity added." };
}

export async function updateActivityAction(
  activityId: string,
  tripId: string,
  input: ActivityInput
): Promise<ActionResult> {
  const parsed = parseServerInput(activitySchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase
    .from("activities")
    .update({
      ...parsed.data,
      notes: parsed.data.notes || null
    })
    .eq("id", activityId);

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Activity updated." };
}

export async function deleteActivityAction(activityId: string, tripId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase.from("activities").delete().eq("id", activityId);
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Activity removed." };
}

export async function updateBudgetAction(tripId: string, input: BudgetInput): Promise<ActionResult> {
  const parsed = parseServerInput(budgetSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await ctx.data.supabase
    .from("budget_breakdown")
    .upsert({ ...parsed.data, trip_id: tripId }, { onConflict: "trip_id" });

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Budget updated." };
}

export async function createPackingItemAction(tripId: string, input: PackingItemInput): Promise<ActionResult> {
  const parsed = parseServerInput(packingItemSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase).from("packing_checklist").insert({
    ...parsed.data,
    trip_id: tripId,
    is_packed: false
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Packing item added." };
}

export async function togglePackingItemAction(
  tripId: string,
  itemId: string,
  isPacked: boolean
): Promise<ActionResult> {
  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase)
    .from("packing_checklist")
    .update({ is_packed: isPacked })
    .eq("id", itemId)
    .eq("trip_id", tripId);

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: isPacked ? "Item marked packed." : "Item marked unpacked." };
}

export async function deletePackingItemAction(tripId: string, itemId: string): Promise<ActionResult> {
  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase)
    .from("packing_checklist")
    .delete()
    .eq("id", itemId)
    .eq("trip_id", tripId);

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Packing item removed." };
}

export async function createTripNoteAction(tripId: string, input: TripNoteInput): Promise<ActionResult> {
  const parsed = parseServerInput(tripNoteSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase).from("trip_notes").insert({
    ...parsed.data,
    trip_id: tripId
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Note saved." };
}

export async function updateTripNoteAction(noteId: string, tripId: string, input: TripNoteInput): Promise<ActionResult> {
  const parsed = parseServerInput(tripNoteSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase)
    .from("trip_notes")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", noteId)
    .eq("trip_id", tripId);

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Note updated." };
}

export async function deleteTripNoteAction(noteId: string, tripId: string): Promise<ActionResult> {
  const ctx = await getTripWriteContext(tripId);
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase)
    .from("trip_notes")
    .delete()
    .eq("id", noteId)
    .eq("trip_id", tripId);

  if (error) return { ok: false, message: error.message };
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "Note deleted." };
}

export async function updateProfileAction(input: ProfileInput): Promise<ActionResult> {
  const parsed = parseServerInput(profileSchema, input);
  if (!parsed.ok || !parsed.data) return actionFailure(parsed.message);

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { error } = await writableClient(ctx.data.supabase)
    .from("users")
    .update({
      name: parsed.data.name,
      avatar: parsed.data.avatar || null
    })
    .eq("id", ctx.data.userId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile updated." };
}

export async function shareTripAction(tripId: string): Promise<ActionResult<{ url: string; token: string }>> {
  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { supabase } = ctx.data;
  const { data: existing } = await supabase.from("shared_trips").select("public_token").eq("trip_id", tripId).maybeSingle();
  const token = existing?.public_token || crypto.randomUUID().replaceAll("-", "");

  if (!existing) {
    const { error } = await supabase.from("shared_trips").insert({ trip_id: tripId, public_token: token });
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath(`/trips/${tripId}`);
  revalidatePath(`/share/${token}`);
  return { ok: true, message: "Share link ready.", data: { token, url: absoluteUrl(`/share/${token}`) } };
}

export async function applyAiPlanAction(tripId: string, plan: AiGeneratedPlan): Promise<ActionResult> {
  const parsed = aiRequestSchema.safeParse({
    tripId,
    destination: plan.destination,
    budget: plan.budget,
    mood: plan.mood,
    numberOfDays: plan.numberOfDays
  });

  if (!parsed.success) return { ok: false, message: "AI plan is not valid for this trip." };

  const ctx = await getActionContext();
  if (!ctx.ok || !ctx.data) return actionFailure(ctx.message);

  const { supabase } = ctx.data;
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("start_date")
    .eq("id", tripId)
    .single();

  if (tripError || !trip) return { ok: false, message: tripError?.message || "Trip not found." };

  const { data: existingStops } = await supabase.from("trip_stops").select("position").eq("trip_id", tripId);
  let position = (existingStops ?? []).reduce((max, stop) => Math.max(max, Number(stop.position || 0)), -1) + 1;
  let cursor = new Date(`${trip.start_date}T00:00:00`);

  const stopRows = plan.suggestedStops.map((stop) => {
    const durationDays = Math.max(1, stop.days);
    const start = cursor;
    const end = addDays(cursor, durationDays - 1);
    cursor = addDays(end, 1);

    return {
      trip_id: tripId,
      city_name: stop.city,
      country: stop.country,
      start_date: formatISO(start, { representation: "date" }),
      end_date: formatISO(end, { representation: "date" }),
      position: position++
    };
  });

  const { data: insertedStops, error: stopError } = await supabase
    .from("trip_stops")
    .insert(stopRows)
    .select("id, city_name");

  if (stopError) return { ok: false, message: stopError.message };

  const stopIdByCity = new Map((insertedStops ?? []).map((stop) => [String(stop.city_name).toLowerCase(), stop.id]));
  const activityRows = plan.days.flatMap((day) => {
    const stopId = stopIdByCity.get(day.city.toLowerCase()) ?? insertedStops?.[0]?.id;
    if (!stopId) return [];
    return day.activities.map((activity) => ({
      stop_id: stopId,
      title: activity.title,
      category: activity.category,
      estimated_cost: Math.max(0, Number(activity.estimatedCost || 0)),
      duration: Math.max(15, Number(activity.durationMinutes || 60)),
      notes: activity.notes
    }));
  });

  if (activityRows.length > 0) {
    const { error: activityError } = await supabase.from("activities").insert(activityRows);
    if (activityError) return { ok: false, message: activityError.message };
  }

  await supabase.from("budget_breakdown").upsert(
    {
      trip_id: tripId,
      transport_cost: plan.budgetBreakdown.transport,
      accommodation_cost: plan.budgetBreakdown.accommodation,
      food_cost: plan.budgetBreakdown.food,
      activity_cost: plan.budgetBreakdown.activities,
      misc_cost: plan.budgetBreakdown.misc
    },
    { onConflict: "trip_id" }
  );

  revalidatePath(`/trips/${tripId}`);
  return { ok: true, message: "AI plan applied to your itinerary." };
}
