import { Skeleton } from "@/components/feedback/states";

export default function Loading() {
  return (
    <div className="space-y-3 p-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
