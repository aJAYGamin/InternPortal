import { shortDate } from "../utils";

interface WeekNavigatorProps {
  week: string[];
  /** False on the week the internship starts in */
  canGoBack: boolean;
  /** False on the current week and on the week the internship ends in */
  canGoForward: boolean;
  moveWeek: (direction: -1 | 1) => void;
}

const BUTTON = "py-1 text-caption font-bold text-primary disabled:text-slate-400";

/** Renders "Previous  |  Jul 14 – Jul 18  |  Next"; each side is disabled at the edge of the log */
export default function WeekNavigator({ week, canGoBack, canGoForward, moveWeek }: WeekNavigatorProps) {
  return (
    <div className="flex items-center justify-between px-5 pb-2">
      <button onClick={() => moveWeek(-1)} aria-label="View previous week" disabled={!canGoBack} className={BUTTON}>
        Previous
      </button>
      <span className="text-xs font-semibold text-muted">
        {shortDate(week[0])} – {shortDate(week[4])}
      </span>
      <button onClick={() => moveWeek(1)} aria-label="View next week" disabled={!canGoForward} className={BUTTON}>
        Next
      </button>
    </div>
  );
}
