import { Skeleton } from "@/components/ui/skeleton";

export default function ShareLoading() {
  return (
    <main className="container space-y-6 py-8">
      <Skeleton className="h-72" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-[520px]" />
    </main>
  );
}
