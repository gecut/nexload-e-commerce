import { cn } from "@heroui/styles";

export type BreadcrumbsSkeletonProps = { className?: string };

/** The path of a page that is not known yet. As high as `Breadcrumbs`, whose links are pressables, so what stands below does not move. */
export function BreadcrumbsSkeleton({ className }: BreadcrumbsSkeletonProps) {
  return (
    <div aria-hidden="true" className={cn("min-h-control-sm flex items-center", className)}>
      <div className="bg-default/60 rounded-soft-sm h-5 w-48" />
    </div>
  );
}
