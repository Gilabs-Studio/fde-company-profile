import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background text-foreground px-6 sm:px-10 lg:px-12 py-28 max-w-7xl mx-auto space-y-12">
      <div className="max-w-4xl space-y-5">
        <Skeleton className="h-4 w-48 rounded-lg" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-3/4 rounded-xl" />
        <Skeleton className="h-6 w-2/3 rounded-lg" />
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
