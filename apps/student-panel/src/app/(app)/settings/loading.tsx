import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-40" />
      <div className="surface-card space-y-4 p-6">
        <SkeletonText lines={4} />
      </div>
      <div className="surface-card space-y-4 p-6">
        <SkeletonText lines={3} />
      </div>
    </div>
  );
}
