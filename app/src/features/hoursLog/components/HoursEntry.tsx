import { cn } from "@lib/cn";
import { pillClass } from "@styles/ui";
import { STATUS_META } from "../../requests/utils";
import type { HourEntry } from "../types";

interface HoursEntryProps {
  entry: HourEntry;
  /** Logged on a day outside the internship (e.g. the dates changed later), so it doesn't count */
  outsidePeriod?: boolean;
}

/**
 * Renders information for each log, include
 * - Number of hours
 * - Log description
 * - Log project
 * - Approval status (pending / approved / rejected) and the admin's note, if any
 */
export default function HoursEntry({ entry, outsidePeriod }: HoursEntryProps) {
  const meta = STATUS_META[entry.status];
  const rejected = entry.status === "rejected";

  return (
    <div className={cn("flex items-center gap-2.5 rounded-card bg-neutral-50 px-2.5 py-1.5", rejected && "opacity-70")}>
      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary-light text-xs font-bold text-primary">
        {entry.hours}h
      </div>

      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-sm font-medium", rejected && "line-through")}>{entry.description}</div>
        <div className="mt-px text-xs">
          {entry.project}
          {outsidePeriod && <span className="text-muted"> · outside your internship, not counted</span>}
        </div>
        {entry.adminNote && <div className="mt-px text-xs text-muted">Admin note: {entry.adminNote}</div>}
      </div>

      <span className={cn(pillClass, meta.className, "shrink-0")}>{meta.label}</span>
    </div>
  );
}
