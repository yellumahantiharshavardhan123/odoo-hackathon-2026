import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardSummary, getRequiredUser } from "@/lib/data/trips";

export const metadata: Metadata = {
  title: "Dashboard"
};

export default async function DashboardPage() {
  const [{ user }, summary] = await Promise.all([getRequiredUser(), getDashboardSummary()]);
  const name = user.user_metadata?.name || user.email?.split("@")[0] || "Traveler";

  return <DashboardView summary={summary} name={name} />;
}
