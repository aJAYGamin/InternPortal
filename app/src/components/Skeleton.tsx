import { cn } from "@lib/cn";

/** A grey placeholder block that pulses while content loads; size it with `className` */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-slate-200/70", className)} />;
}

interface SkeletonRowsProps {
  rows?: number;
  /** A round placeholder at the start of each row, for lists of people */
  avatar?: boolean;
  className?: string;
  /** Read out instead of the placeholders, e.g. "Loading tickets" */
  label?: string;
}

/**
 * Placeholder rows shaped like a list (a title line and a shorter detail line),
 * so the page doesn't jump when the real rows arrive.
 */
export default function SkeletonRows({ rows = 3, avatar = false, className, label = "Loading" }: SkeletonRowsProps) {
  return (
    <div role="status" aria-label={label} className={cn("flex flex-col divide-y divide-divider", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-5 py-3.5">
          {avatar && <Skeleton className="size-8.5 shrink-0 rounded-full" />}
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className={cn("h-3.5", i % 2 ? "w-1/2" : "w-2/3")} />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
