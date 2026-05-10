"use client";

import jsPDF from "jspdf";
import type { TripDetails } from "@/lib/types";
import { getBudgetInsights } from "@/lib/budget";
import { formatCurrency, formatDateRange } from "@/lib/utils";

export function exportTripPdf(trip: TripDetails) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 52;

  const addPageIfNeeded = (height = 56) => {
    if (y + height < doc.internal.pageSize.getHeight() - margin) return;
    doc.addPage();
    y = margin;
  };

  doc.setFillColor(9, 13, 24);
  doc.rect(0, 0, pageWidth, 130, "F");
  doc.setTextColor(248, 250, 252);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text(trip.title, margin, y);
  y += 28;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(formatDateRange(trip.start_date, trip.end_date), margin, y);
  y += 18;
  doc.text(`Status: ${trip.status.toUpperCase()}  |  Target budget: ${formatCurrency(trip.total_budget)}`, margin, y);
  y = 166;

  const insights = getBudgetInsights(trip);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Budget Overview", margin, y);
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Planned spend: ${formatCurrency(insights.plannedSpend)}`, margin, y);
  doc.text(`Cost per day: ${formatCurrency(insights.costPerDay)}`, margin + 210, y);
  y += 24;

  doc.setFont("helvetica", "bold");
  doc.text("Smart Insights", margin, y);
  y += 16;
  doc.setFont("helvetica", "normal");
  insights.insights.forEach((insight) => {
    addPageIfNeeded(28);
    const lines = doc.splitTextToSize(`- ${insight}`, pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 6;
  });

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Itinerary", margin, y);
  y += 22;

  trip.trip_stops.forEach((stop, index) => {
    addPageIfNeeded(70);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`${index + 1}. ${stop.city_name}, ${stop.country}`, margin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(formatDateRange(stop.start_date, stop.end_date), margin + 250, y);
    y += 18;

    if (stop.activities.length === 0) {
      doc.text("No activities added yet.", margin + 16, y);
      y += 18;
    }

    stop.activities.forEach((activity) => {
      addPageIfNeeded(34);
      const text = `${activity.title} (${activity.category}) - ${formatCurrency(activity.estimated_cost)}, ${activity.duration} min`;
      doc.text(text, margin + 16, y);
      y += 14;
      if (activity.notes) {
        const lines = doc.splitTextToSize(activity.notes, pageWidth - margin * 2 - 16);
        doc.setTextColor(71, 85, 105);
        doc.text(lines, margin + 16, y);
        doc.setTextColor(15, 23, 42);
        y += lines.length * 12 + 6;
      } else {
        y += 4;
      }
    });
    y += 8;
  });

  doc.save(`${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "traveloop"}-itinerary.pdf`);
}
