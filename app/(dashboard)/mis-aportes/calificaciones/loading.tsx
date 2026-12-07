import Skeleton from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-4 h-4 w-36" />
      <Skeleton className="mb-6 h-8 w-40 max-md:mb-4" />
      <Skeleton className="mb-5 h-60 w-full rounded-lg" />
      <Skeleton className="h-80 w-full rounded-lg max-md:h-48" />
    </div>
  );
}
