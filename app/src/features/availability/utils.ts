import { MAX_OVERRIDE_NOTE, MAX_RANGES_PER_DAY, TIME_STEP_MINUTES } from "./mockData";
import type { Availability, AvailabilityOverride, DayAvailability, OverrideInput, SchedulePreset, TimeRange, WeekSchedule } from "./types";

const DAY_MINUTES = 24 * 60;

/** A week with nothing set: unavailable every day */
export const emptyWeek = (): WeekSchedule => Array.from({ length: 7 }, () => []);

export function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(minutes: number) {
  const m = Math.min(Math.max(minutes, 0), DAY_MINUTES);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Every pickable time, "00:00" through "24:00" */
export const TIME_OPTIONS = Array.from({ length: DAY_MINUTES / TIME_STEP_MINUTES + 1 }, (_, i) => fromMinutes(i * TIME_STEP_MINUTES));

/** True for "HH:MM" on the time step, within the day */
export function isTime(value: unknown): value is string {
  return typeof value === "string" && /^\d{2}:\d{2}$/.test(value) && TIME_OPTIONS.includes(value);
}

/** "13:30" → "1:30 PM"; "24:00" → "Midnight" */
export function formatTime(time: string) {
  const minutes = toMinutes(time);
  if (minutes === DAY_MINUTES) return "Midnight";
  const h = Math.floor(minutes / 60);
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${suffix}`;
}

export const formatRange = (r: TimeRange) => `${formatTime(r.start)} – ${formatTime(r.end)}`;

export const sortRanges = (ranges: TimeRange[]) => [...ranges].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

/** Hours covered by the ranges, e.g. 9:00–12:00 + 13:00–17:00 → 7 */
export const rangeHours = (ranges: TimeRange[]) => ranges.reduce((sum, r) => sum + (toMinutes(r.end) - toMinutes(r.start)) / 60, 0);

export const weeklyHours = (week: WeekSchedule) => week.reduce((sum, day) => sum + rangeHours(day), 0);

/** "7h", "7.5h" */
export const formatHours = (hours: number) => `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;

/** Why one day's ranges can't be saved, or null when they're fine */
export function rangesError(ranges: TimeRange[]): string | null {
  if (ranges.length > MAX_RANGES_PER_DAY) return `Use at most ${MAX_RANGES_PER_DAY} blocks of time a day`;
  if (ranges.some((r) => !isTime(r.start) || !isTime(r.end))) return "Pick a start and end time";
  if (ranges.some((r) => toMinutes(r.end) <= toMinutes(r.start))) return "End time must be after the start time";

  const sorted = sortRanges(ranges);
  if (sorted.some((r, i) => i > 0 && toMinutes(r.start) < toMinutes(sorted[i - 1].end))) return "These times overlap";
  return null;
}

/** Problems per weekday (0 = Sunday); empty when the whole week is fine */
export function weekErrors(week: WeekSchedule): Record<number, string> {
  const errors: Record<number, string> = {};
  week.forEach((ranges, day) => {
    const problem = rangesError(ranges);
    if (problem) errors[day] = problem;
  });
  return errors;
}

/** True for a 7-day schedule shaped like `WeekSchedule` (checks data coming into the mock API) */
export function isWeekSchedule(value: unknown): value is WeekSchedule {
  return (
    Array.isArray(value) &&
    value.length === 7 &&
    value.every((day) => Array.isArray(day) && day.every((r) => r && typeof r === "object" && "start" in r && "end" in r))
  );
}

/** The week a quick-fill button produces: `preset.ranges` on its days, unavailable the rest */
export function applyPreset(preset: SchedulePreset): WeekSchedule {
  return emptyWeek().map((_, day) => (preset.days.includes(day) ? preset.ranges.map((r) => ({ ...r })) : []));
}

/** Copies day `from`'s hours onto each day in `to` */
export function copyDayTo(week: WeekSchedule, from: number, to: number[]): WeekSchedule {
  return week.map((ranges, day) => (day !== from && to.includes(day) ? week[from].map((r) => ({ ...r })) : ranges));
}

/**
 * The block of time a new "+ Add hours" row starts with: an hour, one hour after
 * the day's last block ends. Null when there's no room left in the day.
 */
export function nextRange(ranges: TimeRange[]): TimeRange | null {
  if (ranges.length >= MAX_RANGES_PER_DAY) return null;
  const lastEnd = Math.max(0, ...ranges.map((r) => toMinutes(r.end)));
  const start = ranges.length ? lastEnd + 60 : 9 * 60;
  if (start + 60 > DAY_MINUTES) return null;
  return { start: fromMinutes(start), end: fromMinutes(start + 60) };
}

/** Changes a range's start, pushing its end out by an hour when it would no longer be after the start */
export function withStart(range: TimeRange, start: string): TimeRange {
  const end = toMinutes(range.end) > toMinutes(start) ? range.end : fromMinutes(toMinutes(start) + 60);
  return { start, end };
}

export function sameRanges(a: TimeRange[], b: TimeRange[]) {
  if (a.length !== b.length) return false;
  const sortedB = sortRanges(b);
  return sortRanges(a).every((r, i) => r.start === sortedB[i].start && r.end === sortedB[i].end);
}

export const sameWeek = (a: WeekSchedule, b: WeekSchedule) => a.every((day, i) => sameRanges(day, b[i] ?? []));

/** `YYYY-MM-DD` in local time (not UTC, so late-evening dates don't jump a day) */
export function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Noon on that date, so daylight-saving changes can't move it to another day */
const atNoon = (key: string) => new Date(`${key}T12:00:00`);

export function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && localDateKey(atNoon(value)) === value;
}

export function addDays(key: string, days: number) {
  const d = atNoon(key);
  d.setDate(d.getDate() + days);
  return localDateKey(d);
}

export const weekdayOf = (key: string) => atNoon(key).getDay();

/** "Today", "Tomorrow", or "Fri, Dec 4" */
export function dayLabel(key: string, today: string) {
  if (key === today) return "Today";
  if (key === addDays(today, 1)) return "Tomorrow";
  return atNoon(key).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "Friday, December 4" */
export const longDayLabel = (key: string) =>
  atNoon(key).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

/** The hours on `date`: its exception if there is one, otherwise that weekday's weekly hours */
export function dayAvailability({ weekly, overrides }: Pick<Availability, "weekly" | "overrides">, date: string): DayAvailability {
  const override = overrides.find((o) => o.date === date);
  if (override) return { date, ranges: override.kind === "off" ? [] : sortRanges(override.ranges), override };
  return { date, ranges: sortRanges(weekly[weekdayOf(date)] ?? []) };
}

/** `count` days starting at `from` */
export function upcomingDays(availability: Pick<Availability, "weekly" | "overrides">, from: string, count: number) {
  return Array.from({ length: count }, (_, i) => dayAvailability(availability, addDays(from, i)));
}

/** Exceptions from `today` on, soonest first (past ones are hidden) */
export function upcomingOverrides(overrides: AvailabilityOverride[], today: string) {
  return overrides.filter((o) => o.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

/** True once there's a weekly schedule or an upcoming exception to show */
export function hasAvailability(availability: Pick<Availability, "weekly" | "overrides">, today: string) {
  return availability.weekly.some((day) => day.length > 0) || upcomingOverrides(availability.overrides, today).length > 0;
}

/** Why an exception can't be saved, or null when it's fine */
export function overrideError(input: OverrideInput, today: string): string | null {
  if (!isDateKey(input.date)) return "Pick a date";
  if (input.date < today) return "Pick today or a later date";
  if (input.kind !== "off" && input.kind !== "custom") return "Choose unavailable or different hours";
  if (input.kind === "custom") {
    if (input.ranges.length === 0) return "Add the hours you're available that day";
    const problem = rangesError(input.ranges);
    if (problem) return problem;
  }
  if ((input.note ?? "").trim().length > MAX_OVERRIDE_NOTE) return `Keep the note under ${MAX_OVERRIDE_NOTE} characters`;
  return null;
}

/** Compact time for the team grid: "09:00" → "9a", "13:30" → "1:30p", "24:00" → "12a" */
export function formatShortTime(time: string) {
  const minutes = toMinutes(time) % DAY_MINUTES;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "a" : "p"}`;
}

export const formatShortRange = (r: TimeRange) => `${formatShortTime(r.start)}–${formatShortTime(r.end)}`;

/** The times every list has in common, e.g. [9–17] and [13–20] → [13–17] */
export function intersectRanges(lists: TimeRange[][]): TimeRange[] {
  if (lists.length === 0) return [];
  return lists.slice(1).reduce<TimeRange[]>((acc, ranges) => {
    const out: TimeRange[] = [];
    for (const a of acc) {
      for (const b of ranges) {
        const start = Math.max(toMinutes(a.start), toMinutes(b.start));
        const end = Math.min(toMinutes(a.end), toMinutes(b.end));
        if (end > start) out.push({ start: fromMinutes(start), end: fromMinutes(end) });
      }
    }
    return sortRanges(out);
  }, sortRanges(lists[0]));
}

/** True when one of `ranges` covers all of `slot` */
export const coversRange = (ranges: TimeRange[], slot: TimeRange) =>
  ranges.some((r) => toMinutes(r.start) <= toMinutes(slot.start) && toMinutes(r.end) >= toMinutes(slot.end));

/** Monday of the week `key` falls in */
export const mondayOf = (key: string) => addDays(key, -((weekdayOf(key) + 6) % 7));
