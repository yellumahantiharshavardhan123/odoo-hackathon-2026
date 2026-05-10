import { cn } from "@/lib/utils";

export function Progress({ value, className }: { value: number; className?: string }) {
  const safeValue = Math.min(100, Math.max(0, value));

  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-white/[0.08]", className)} role="progressbar">
      <div
        className="h-full rounded-full bg-gradient-to-r from-indigo-glow to-cyan-glow transition-all"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
