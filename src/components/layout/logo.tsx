import Link from "next/link";
import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/dashboard" className={cn("flex items-center gap-2 font-semibold tracking-normal", className)}>
      <span className="flex size-9 items-center justify-center rounded-md bg-gradient-to-br from-indigo-glow to-cyan-glow text-white shadow-cyan">
        <Compass className="size-5" />
      </span>
      <span className="text-lg">Traveloop</span>
    </Link>
  );
}
