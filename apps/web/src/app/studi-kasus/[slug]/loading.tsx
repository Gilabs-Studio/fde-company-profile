import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background text-foreground px-6 sm:px-10 lg:px-12 py-24 max-w-7xl mx-auto space-y-10">
      <Skeleton className="h-5 w-64 rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-6 w-5/6 rounded-lg" />
        </div>
        <Skeleton className="lg:col-span-4 h-48 w-full rounded-2xl" />
      </div>
      <Skeleton className="aspect-video w-full rounded-2xl" />
    </div>
  );
}
