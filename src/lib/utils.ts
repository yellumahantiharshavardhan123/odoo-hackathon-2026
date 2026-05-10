import { type ClassValue, clsx } from "clsx";
import { differenceInCalendarDays, eachDayOfInterval, format, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value: string | null | undefined, fallback = "Not set") {
  if (!value) return fallback;
  try {
    return format(parseISO(value), "MMM d, yyyy");
  } catch {
    return fallback;
  }
}

export function formatDateRange(startDate: string, endDate: string) {
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

export function tripDayCount(startDate: string, endDate: string) {
  try {
    return Math.max(1, differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1);
  } catch {
    return 1;
  }
}

export function daysBetween(startDate: string, endDate: string) {
  try {
    return eachDayOfInterval({ start: parseISO(startDate), end: parseISO(endDate) });
  } catch {
    return [];
  }
}

export function numberFromFormData(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function absoluteUrl(path: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${baseUrl.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export function initials(nameOrEmail?: string | null) {
  if (!nameOrEmail) return "TL";
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
