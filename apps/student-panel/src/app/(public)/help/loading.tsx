import { ListSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Skeleton className="h-9 w-56" />
      <ListSkeleton rows={6} />
    </div>
  );
}
