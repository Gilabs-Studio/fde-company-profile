import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-svh bg-background text-foreground px-5 sm:px-8 pt-28 pb-20 max-w-3xl mx-auto space-y-14">
      <div className="flex flex-col items-center space-y-5">
        <Skeleton className="h-12 w-full max-w-2xl rounded-xl" />
        <Skeleton className="h-5 w-full max-w-xl rounded-lg" />
        <Skeleton className="h-5 w-2/3 max-w-md rounded-lg" />
        <div className="flex items-center gap-3 pt-2">
          <Skeleton className="h-11 w-40 rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
      </div>

      <Skeleton className="h-72 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}
