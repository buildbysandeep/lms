import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-6 py-10">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <CardGridSkeleton count={9} />
    </div>
  );
}
