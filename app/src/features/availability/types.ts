/** One block of time on a day; times are "HH:MM" (24-hour, 30-minute steps; "24:00" is midnight at the end of the day) */
export interface TimeRange {
  start: string;
  end: string;
}

/**
 * The repeating weekly schedule: the hours for each weekday, indexed like
 * `Date.getDay()` (0 = Sunday … 6 = Saturday). An empty day means unavailable.
 */
export type WeekSchedule = TimeRange[][];

/** "off": unavailable all day; "custom": different hours than the weekly schedule */
export type OverrideKind = "off" | "custom";

/** A one-off change for a single date (time off, or different hours) */
export interface AvailabilityOverride {
  id: string;
  /** `YYYY-MM-DD`, local time */
  date: string;
  kind: OverrideKind;
  /** Empty when `kind` is "off" */
  ranges: TimeRange[];
  note?: string;
}

export type OverrideInput = Omit<AvailabilityOverride, "id">;

/** One user's availability: set the weekly schedule once, then add exceptions */
export interface Availability {
  userId: string;
  weekly: WeekSchedule;
  overrides: AvailabilityOverride[];
  /** When the weekly schedule was last saved; null until it has been */
  updatedAt: string | null;
}

/** What a single date looks like once the exceptions are applied to the weekly schedule */
export interface DayAvailability {
  date: string;
  ranges: TimeRange[];
  /** Set when an exception replaces the weekly hours on this date */
  override?: AvailabilityOverride;
}

/** A "quick fill" button that replaces the whole weekly schedule */
export interface SchedulePreset {
  id: string;
  label: string;
  /** Weekdays (0 = Sunday) that get `ranges`; the rest become unavailable */
  days: number[];
  ranges: TimeRange[];
}

/**
 * Someone's availability as the team sees it on the Schedule tab. Exception notes
 * are only included for the signed-in user (they can be personal, e.g. "Dentist").
 */
export interface PersonAvailability {
  userId: string;
  name: string;
  email: string;
  /** "admin" people have no title; they're grouped as Admins */
  isAdmin: boolean;
  titleId: string | null;
  titleName: string;
  isMe: boolean;
  weekly: WeekSchedule;
  overrides: AvailabilityOverride[];
}
