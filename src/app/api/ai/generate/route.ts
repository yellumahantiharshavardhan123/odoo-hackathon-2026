import { NextResponse } from "next/server";
import { aiRequestSchema, type AiRequestInput } from "@/lib/schemas";
import type { ActivityCategory, AiGeneratedPlan } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const travelPlanJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "summary",
    "destination",
    "budget",
    "mood",
    "numberOfDays",
    "suggestedStops",
    "days",
    "budgetBreakdown",
    "travelTips"
  ],
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    destination: { type: "string" },
    budget: { type: "number" },
    mood: { type: "string", enum: ["Chill", "Adventure", "Luxury", "Party", "Family"] },
    numberOfDays: { type: "integer" },
    suggestedStops: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["city", "country", "days", "rationale"],
        properties: {
          city: { type: "string" },
          country: { type: "string" },
          days: { type: "integer" },
          rationale: { type: "string" }
        }
      }
    },
    days: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "city", "theme", "activities", "estimatedDailyCost"],
        properties: {
          day: { type: "integer" },
          city: { type: "string" },
          theme: { type: "string" },
          estimatedDailyCost: { type: "number" },
          activities: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "category", "estimatedCost", "durationMinutes", "notes"],
              properties: {
                title: { type: "string" },
                category: {
                  type: "string",
                  enum: ["Adventure", "Food", "Sightseeing", "Shopping", "Relaxation", "Nightlife"]
                },
                estimatedCost: { type: "number" },
                durationMinutes: { type: "integer" },
                notes: { type: "string" }
              }
            }
          }
        }
      }
    },
    budgetBreakdown: {
      type: "object",
      additionalProperties: false,
      required: ["transport", "accommodation", "food", "activities", "misc"],
      properties: {
        transport: { type: "number" },
        accommodation: { type: "number" },
        food: { type: "number" },
        activities: { type: "number" },
        misc: { type: "number" }
      }
    },
    travelTips: {
      type: "array",
      items: { type: "string" }
    }
  }
} as const;

const mockEnabledValues = new Set(["1", "true", "yes", "on"]);

type DemoAiPlan = AiGeneratedPlan & {
  itinerary: Array<{
    day: number;
    title: string;
    activities: string[];
    estimatedCost: number;
  }>;
  recommendations: string[];
  source: "mock" | "openai" | "mock-fallback";
};

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

function isMockAiEnabled() {
  return mockEnabledValues.has(String(process.env.MOCK_AI || process.env.MOCK_MODE || "").toLowerCase());
}

function inr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0
  }).format(amount);
}

function splitDestination(destination: string) {
  const parts = destination
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return {
    city: parts[0] || destination,
    country: parts.length > 1 ? parts[parts.length - 1] : "India",
    stops: parts.length > 2 ? parts.slice(0, -1) : [parts[0] || destination]
  };
}

function dailyTemplates(mood: AiRequestInput["mood"]) {
  const common = [
    {
      title: "Explore Local Culture",
      theme: "Heritage, food, and neighborhood stories",
      category: "Sightseeing" as ActivityCategory,
      activities: ["Visit famous landmarks", "Try local food", "Evening market walk"],
      estimatedCost: 1200,
      notes: "Start early, keep the evening flexible, and leave time for photos."
    },
    {
      title: "Adventure & Fun",
      theme: "Action, viewpoints, and a lively night out",
      category: "Adventure" as ActivityCategory,
      activities: ["Adventure activities", "Photography spots", "Nightlife exploration"],
      estimatedCost: 1500,
      notes: "Pre-book popular activities and use trusted transport after dark."
    },
    {
      title: "Relaxation Day",
      theme: "Slow cafes, light sightseeing, and shopping",
      category: "Relaxation" as ActivityCategory,
      activities: ["Cafe hopping", "Relaxing sightseeing", "Local shopping"],
      estimatedCost: 1000,
      notes: "Keep this day light so the itinerary feels comfortable, not rushed."
    },
    {
      title: "Hidden Gems Circuit",
      theme: "Local favorites and underrated corners",
      category: "Food" as ActivityCategory,
      activities: ["Breakfast at a local institution", "Explore a lesser-known district", "Sunset viewpoint"],
      estimatedCost: 1300,
      notes: "Ask locals for seasonal picks and keep cash for small vendors."
    },
    {
      title: "Signature Experience",
      theme: "A memorable finale with comfort built in",
      category: mood === "Luxury" ? ("Shopping" as ActivityCategory) : ("Sightseeing" as ActivityCategory),
      activities: ["Premium local experience", "Souvenir shopping", "Scenic dinner spot"],
      estimatedCost: mood === "Luxury" ? 2400 : 1400,
      notes: "Reserve the main experience in advance and keep the evening unhurried."
    }
  ];

  if (mood === "Family") {
    return common.map((day) => ({
      ...day,
      theme: day.theme.replace("night out", "family-friendly evening"),
      activities: day.activities.map((activity) =>
        activity === "Nightlife exploration" ? "Family-friendly evening show" : activity
      )
    }));
  }

  if (mood === "Party") {
    return common.map((day, index) => ({
      ...day,
      theme: index % 2 === 0 ? day.theme : "Social spots, music, and late-evening energy",
      category: index % 2 === 0 ? day.category : ("Nightlife" as ActivityCategory)
    }));
  }

  return common;
}

function createMockPlan(input: AiRequestInput, source: DemoAiPlan["source"] = "mock"): DemoAiPlan {
  const { destination, budget, mood, numberOfDays } = input;
  const destinationParts = splitDestination(destination);
  const templates = dailyTemplates(mood);
  const recommendedDailyCap = Math.max(900, Math.round(budget / Math.max(numberOfDays, 1) / 10) * 10);
  const recommendations = [
    "Carry comfortable shoes",
    "Keep emergency cash",
    "Use local transport for savings",
    "Save offline maps before heading out",
    "Book popular experiences one day in advance"
  ];

  const itinerary = Array.from({ length: numberOfDays }, (_, index) => {
    const template = templates[index % templates.length];
    return {
      day: index + 1,
      title: template.title,
      activities: template.activities,
      estimatedCost: Math.min(template.estimatedCost, Math.max(800, recommendedDailyCap))
    };
  });

  const days = itinerary.map((day, index) => {
    const template = templates[index % templates.length];
    const city = destinationParts.stops[index % destinationParts.stops.length] || destinationParts.city;
    const activityCost = Math.max(250, Math.round(day.estimatedCost / day.activities.length / 50) * 50);

    return {
      day: day.day,
      city,
      theme: template.theme,
      estimatedDailyCost: day.estimatedCost,
      activities: day.activities.map((activity, activityIndex) => ({
        title: activity,
        category:
          activity.includes("food") || activity.includes("Breakfast")
            ? ("Food" as ActivityCategory)
            : activity.includes("Nightlife")
              ? ("Nightlife" as ActivityCategory)
              : template.category,
        estimatedCost: activityIndex === day.activities.length - 1 ? Math.max(0, day.estimatedCost - activityCost * (day.activities.length - 1)) : activityCost,
        durationMinutes: activity.includes("Evening") || activity.includes("Nightlife") ? 120 : 90,
        notes: template.notes
      }))
    };
  });

  const suggestedStops = destinationParts.stops.map((stop, index) => ({
    city: stop,
    country: destinationParts.country,
    days: Math.max(1, Math.floor(numberOfDays / destinationParts.stops.length) + (index < numberOfDays % destinationParts.stops.length ? 1 : 0)),
    rationale:
      index === 0
        ? `Use ${stop} as the anchor for culture, food, and first-day orientation.`
        : `${stop} adds variety and keeps the route feeling fresh without stretching the budget.`
  }));

  return {
    title: `${numberOfDays}-Day ${mood} Trip to ${destination}`,
    destination,
    budget,
    mood,
    numberOfDays,
    summary: `A ${numberOfDays}-day ${mood.toLowerCase()} trip to ${destination} within a budget of ₹${inr(budget)}.`,
    suggestedStops,
    days,
    budgetBreakdown: {
      transport: Math.round(budget * 0.22),
      accommodation: Math.round(budget * 0.3),
      food: Math.round(budget * 0.18),
      activities: Math.round(budget * 0.2),
      misc: Math.max(0, budget - Math.round(budget * 0.9))
    },
    travelTips: recommendations,
    itinerary,
    recommendations,
    source
  };
}

function buildPrompt(input: AiRequestInput) {
  return [
    `Destination: ${input.destination}`,
    `Budget ceiling: INR ${input.budget}`,
    `Mood: ${input.mood}`,
    `Number of days: ${input.numberOfDays}`,
    "Create a practical, demo-ready travel plan. Keep total estimated costs close to the budget ceiling.",
    "Make activities specific, avoid unsafe recommendations, and vary pacing by mood.",
    "For Luxury, bias toward premium but feasible experiences. For Party, include nightlife safely. For Family, avoid adult-only suggestions."
  ].join("\n");
}

async function createOpenAiPlan(apiKey: string, prompt: string) {
  const { default: OpenAI } = await import("openai");
  const openai = new OpenAI({
    apiKey,
    maxRetries: 2,
    timeout: 35_000
  });

  const response = await openai.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
    input: [
      {
        role: "system",
        content:
          "You are Traveloop's travel planning engine. Return only high-quality structured data that fits the provided JSON schema."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "traveloop_itinerary",
        schema: travelPlanJsonSchema,
        strict: true
      }
    },
    max_output_tokens: 2800
  });

  if (!response.output_text) {
    throw new Error("AI returned an empty plan.");
  }

  return JSON.parse(response.output_text) as AiGeneratedPlan;
}

async function saveGeneratedPlan(
  supabase: SupabaseClient,
  tripId: string | undefined,
  prompt: string,
  plan: AiGeneratedPlan,
  source: DemoAiPlan["source"]
) {
  if (!tripId) return;

  const row = {
    trip_id: tripId,
    prompt: `[${source}] ${prompt}`,
    generated_data: plan
  };
  const { error } = await supabase.from("ai_generated_plans").insert(row);
  if (!error) return;

  const admin = createAdminClient();
  if (!admin) {
    console.warn("Could not save generated AI plan:", error.message);
    return;
  }

  const { error: adminError } = await admin.from("ai_generated_plans").insert(row);
  if (adminError) {
    console.warn("Could not save generated AI plan with admin client:", adminError.message);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = aiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (parsed.data.tripId) {
    const { error } = await supabase.from("trips").select("id").eq("id", parsed.data.tripId).single();
    if (error) return NextResponse.json({ error: "Trip was not found or is not accessible." }, { status: 404 });
  }

  const prompt = buildPrompt(parsed.data);
  const apiKey = process.env.OPENAI_API_KEY;

  let plan: AiGeneratedPlan;
  let source: DemoAiPlan["source"] = "mock";

  if (isMockAiEnabled() || !apiKey) {
    plan = createMockPlan(parsed.data, "mock");
  } else {
    try {
      plan = await createOpenAiPlan(apiKey, prompt);
      source = "openai";
    } catch (error) {
      console.warn("OpenAI generation failed; using mock AI plan:", error instanceof Error ? error.message : error);
      plan = createMockPlan(parsed.data, "mock-fallback");
      source = "mock-fallback";
    }
  }

  await saveGeneratedPlan(supabase, parsed.data.tripId, prompt, plan, source);
  return NextResponse.json({ plan, source });
}
