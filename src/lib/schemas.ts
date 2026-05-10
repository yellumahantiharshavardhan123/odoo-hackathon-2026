import { z } from "zod";
import type { ActivityCategory, Mood, PackingCategory, TripStatus } from "@/lib/types";

export const tripStatuses = ["planning", "booked", "active", "completed", "archived"] as const satisfies readonly TripStatus[];
export const activityCategories = [
  "Adventure",
  "Food",
  "Sightseeing",
  "Shopping",
  "Relaxation",
  "Nightlife"
] as const satisfies readonly ActivityCategory[];
export const moods = ["Chill", "Adventure", "Luxury", "Party", "Family"] as const satisfies readonly Mood[];
export const packingCategories = ["Clothing", "Documents", "Electronics", "Essentials", "Misc"] as const satisfies readonly PackingCategory[];

const dateString = z.string().min(1, "Date is required");
const money = z.coerce.number().min(0, "Must be 0 or more").max(1_000_000, "Amount is too high");

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Name is required").max(80, "Name is too long")
});

export const tripSchema = z
  .object({
    title: z.string().trim().min(2, "Trip title is required").max(120, "Keep the title under 120 characters"),
    description: z.string().trim().max(700, "Description is too long").optional().or(z.literal("")),
    start_date: dateString,
    end_date: dateString,
    status: z.enum(tripStatuses),
    total_budget: money
  })
  .refine((value) => new Date(value.end_date) >= new Date(value.start_date), {
    path: ["end_date"],
    message: "End date must be after start date"
  });

export const stopSchema = z
  .object({
    city_name: z.string().trim().min(2, "City is required").max(100, "City name is too long"),
    country: z.string().trim().min(2, "Country is required").max(100, "Country name is too long"),
    start_date: dateString,
    end_date: dateString
  })
  .refine((value) => new Date(value.end_date) >= new Date(value.start_date), {
    path: ["end_date"],
    message: "End date must be after start date"
  });

export const activitySchema = z.object({
  title: z.string().trim().min(2, "Activity name is required").max(140, "Activity name is too long"),
  category: z.enum(activityCategories),
  estimated_cost: money,
  duration: z.coerce.number().int().min(15, "Minimum duration is 15 minutes").max(1440, "Duration is too long"),
  notes: z.string().trim().max(600, "Notes are too long").optional().or(z.literal(""))
});

export const budgetSchema = z.object({
  transport_cost: money,
  accommodation_cost: money,
  food_cost: money,
  activity_cost: money,
  misc_cost: money
});

export const packingItemSchema = z.object({
  item_name: z.string().trim().min(2, "Item name is required").max(120, "Keep the item under 120 characters"),
  category: z.enum(packingCategories)
});

export const tripNoteSchema = z.object({
  title: z.string().trim().min(2, "Note title is required").max(120, "Keep the title under 120 characters"),
  content: z.string().trim().min(1, "Note content is required").max(3000, "Note is too long")
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80, "Name is too long"),
  avatar: z.string().trim().url("Enter a valid avatar URL").max(500, "Avatar URL is too long").optional().or(z.literal(""))
});

export const aiRequestSchema = z.object({
  tripId: z.string().uuid().optional(),
  destination: z.string().trim().min(2, "Destination is required").max(120, "Destination is too long"),
  budget: money,
  mood: z.enum(moods),
  numberOfDays: z.coerce.number().int().min(1, "At least one day").max(21, "Keep AI plans under 21 days")
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type TripInput = z.infer<typeof tripSchema>;
export type StopInput = z.infer<typeof stopSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type BudgetInput = z.infer<typeof budgetSchema>;
export type PackingItemInput = z.infer<typeof packingItemSchema>;
export type TripNoteInput = z.infer<typeof tripNoteSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type AiRequestInput = z.infer<typeof aiRequestSchema>;
