import type { Activity, BudgetBreakdown, TripDetails, TripStop } from "@/lib/types";
import { formatCurrency, tripDayCount } from "@/lib/utils";

export function activitySpend(stops: TripStop[]) {
  return stops.reduce(
    (total, stop) => total + stop.activities.reduce((stopTotal, activity) => stopTotal + Number(activity.estimated_cost || 0), 0),
    0
  );
}

export function plannedBudgetTotal(budget: BudgetBreakdown | null, fallbackActivitySpend = 0) {
  if (!budget) return fallbackActivitySpend;
  return (
    Number(budget.transport_cost || 0) +
    Number(budget.accommodation_cost || 0) +
    Number(budget.food_cost || 0) +
    Math.max(Number(budget.activity_cost || 0), fallbackActivitySpend) +
    Number(budget.misc_cost || 0)
  );
}

export function costByCity(stops: TripStop[]) {
  return stops.map((stop) => ({
    city: stop.city_name,
    cost: stop.activities.reduce((sum, activity) => sum + Number(activity.estimated_cost || 0), 0)
  }));
}

export function getBudgetInsights(trip: TripDetails) {
  const totalActivitySpend = activitySpend(trip.trip_stops);
  const plannedSpend = plannedBudgetTotal(trip.budget_breakdown, totalActivitySpend);
  const totalBudget = Number(trip.total_budget || 0);
  const dayCount = tripDayCount(trip.start_date, trip.end_date);
  const cityCosts = costByCity(trip.trip_stops);
  const cheapestCity = cityCosts.length ? [...cityCosts].sort((a, b) => a.cost - b.cost)[0] : null;
  const mostExpensiveActivity = trip.trip_stops
    .flatMap((stop) => stop.activities.map((activity) => ({ ...activity, city: stop.city_name })))
    .sort((a, b) => Number(b.estimated_cost || 0) - Number(a.estimated_cost || 0))[0] as
    | (Activity & { city: string })
    | undefined;

  const insights = [
    plannedSpend > totalBudget && totalBudget > 0
      ? `Over budget by ${formatCurrency(plannedSpend - totalBudget)}. Trim flexible activities or misc spend first.`
      : `Budget runway looks healthy with ${formatCurrency(Math.max(totalBudget - plannedSpend, 0))} remaining.`,
    cheapestCity
      ? `${cheapestCity.city} is currently your lowest-cost stop at ${formatCurrency(cheapestCity.cost)} in activities.`
      : "Add city stops to unlock cost-per-city intelligence.",
    mostExpensiveActivity
      ? `${mostExpensiveActivity.title} in ${mostExpensiveActivity.city} is your highest activity cost at ${formatCurrency(mostExpensiveActivity.estimated_cost)}.`
      : "Add activities to identify premium experiences and tradeoffs.",
    `Daily average planned spend is ${formatCurrency(plannedSpend / dayCount)} across ${dayCount} day${dayCount === 1 ? "" : "s"}.`
  ];

  return {
    totalActivitySpend,
    plannedSpend,
    totalBudget,
    dayCount,
    costPerDay: plannedSpend / dayCount,
    cityCosts,
    cheapestCity,
    mostExpensiveActivity,
    insights
  };
}
