import type { SchedulePreset, TimeRange } from "./types";

/** Day names, indexed like `Date.getDay()` */
export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Rows of the weekly editor, Monday first */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Monday to Friday */
export const WORKDAYS = [1, 2, 3, 4, 5];

/** Times can be picked in steps of this many minutes */
export const TIME_STEP_MINUTES = 30;

/** Separate blocks of time allowed on one day (e.g. morning + afternoon around classes) */
export const MAX_RANGES_PER_DAY = 3;

/** Hours a day gets when it's switched on */
export const DEFAULT_RANGE: TimeRange = { start: "09:00", end: "17:00" };

export const MAX_OVERRIDE_NOTE = 120;

/** Days listed under "Next 7 days" on the page, and on the dashboard widget */
export const UPCOMING_DAYS = 7;
export const WIDGET_DAYS = 5;

export const PRESETS: SchedulePreset[] = [
  { id: "weekdays", label: "Weekdays 9–5", days: WORKDAYS, ranges: [{ start: "09:00", end: "17:00" }] },
  { id: "mornings", label: "Weekday mornings", days: WORKDAYS, ranges: [{ start: "09:00", end: "12:00" }] },
  { id: "afternoons", label: "Weekday afternoons", days: WORKDAYS, ranges: [{ start: "13:00", end: "17:00" }] },
];
