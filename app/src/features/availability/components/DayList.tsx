import { cn } from "@lib/cn";
import type { DayAvailability } from "../types";
import { dayLabel, formatRange } from "../utils";

interface DayListProps {
  days: DayAvailability[];
  /** `YYYY-MM-DD`; that row is labelled "Today" and highlighted */
  today: string;
}

/** Upcoming days with their hours after exceptions (dashboard widget and the page's "Next 7 days") */
export default function DayList({ days, today }: DayListProps) {
  return (
    <ul className="flex flex-col">
      {days.map((day) => {
        const isToday = day.date === today;
        return (
          <li key={day.date} className="flex items-start justify-between gap-3 border-b border-divider py-2 last:border-b-0">
            <span className={cn("shrink-0 text-sm", isToday ? "font-bold text-primary" : "font-medium")}>{dayLabel(day.date, today)}</span>
            <div className="min-w-0 text-right text-sm">
              {day.ranges.length ? (
                day.ranges.map((r) => <div key={r.start}>{formatRange(r)}</div>)
              ) : (
                <span className="text-subtle">Unavailable</span>
              )}
              {day.override && (
                <div className="mt-0.5 text-xs text-muted">
                  <span className="rounded-xs bg-tertiary/13 px-1.5 py-px text-2xs font-bold tracking-wider text-tertiary">EXCEPTION</span>
                  {day.override.note && <span className="ml-1">{day.override.note}</span>}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
