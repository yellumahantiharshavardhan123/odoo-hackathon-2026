export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type TripStatus = "planning" | "booked" | "active" | "completed" | "archived";

export type ActivityCategory =
  | "Adventure"
  | "Food"
  | "Sightseeing"
  | "Shopping"
  | "Relaxation"
  | "Nightlife";

export type Mood = "Chill" | "Adventure" | "Luxury" | "Party" | "Family";

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  created_at: string;
};

export type Trip = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: TripStatus;
  total_budget: number;
  cover_image: string | null;
  created_at: string;
};

export type TripStop = {
  id: string;
  trip_id: string;
  city_name: string;
  country: string;
  start_date: string;
  end_date: string;
  position: number;
  activities: Activity[];
};

export type Activity = {
  id: string;
  stop_id: string;
  title: string;
  category: ActivityCategory;
  estimated_cost: number;
  duration: number;
  notes: string | null;
};

export type BudgetBreakdown = {
  id: string;
  trip_id: string;
  transport_cost: number;
  accommodation_cost: number;
  food_cost: number;
  activity_cost: number;
  misc_cost: number;
  total_cost: number;
};

export type SharedTrip = {
  id: string;
  trip_id: string;
  public_token: string;
  created_at: string;
};

export type PackingCategory = "Clothing" | "Documents" | "Electronics" | "Essentials" | "Misc";

export type PackingChecklistItem = {
  id: string;
  trip_id: string;
  item_name: string;
  category: PackingCategory;
  is_packed: boolean;
  created_at: string;
};

export type TripNote = {
  id: string;
  trip_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type TripDetails = Trip & {
  trip_stops: TripStop[];
  budget_breakdown: BudgetBreakdown | null;
  shared_trips?: SharedTrip[];
  packing_checklist: PackingChecklistItem[];
  trip_notes: TripNote[];
};

export type AiDayPlan = {
  day: number;
  city: string;
  theme: string;
  activities: Array<{
    title: string;
    category: ActivityCategory;
    estimatedCost: number;
    durationMinutes: number;
    notes: string;
  }>;
  estimatedDailyCost: number;
};

export type AiGeneratedPlan = {
  title: string;
  summary: string;
  destination: string;
  budget: number;
  mood: Mood;
  numberOfDays: number;
  suggestedStops: Array<{
    city: string;
    country: string;
    days: number;
    rationale: string;
  }>;
  days: AiDayPlan[];
  budgetBreakdown: {
    transport: number;
    accommodation: number;
    food: number;
    activities: number;
    misc: number;
  };
  travelTips: string[];
  itinerary?: Array<{
    day: number;
    title: string;
    activities: string[];
    estimatedCost: number;
  }>;
  recommendations?: string[];
  source?: "mock" | "openai" | "mock-fallback";
};

export type DashboardSummary = {
  totalTrips: number;
  upcomingTrips: number;
  totalBudget: number;
  plannedSpend: number;
  recentTrips: TripDetails[];
};

export type ActionResult<T = unknown> = {
  ok: boolean;
  message: string;
  data?: T;
};
