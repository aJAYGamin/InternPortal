import type { InternRequirements } from "../internConfig/types";
import type { RequestStatus } from "../requests/types";

/** What an intern fills in when logging hours */
export interface HourLog {
  /** `YYYY-MM-DD` day the work was done */
  date: string;
  project: string;
  description: string;
  hours: number;
}

/** A logged entry on the Hours Log page; it only counts toward requirements once approved */
export interface HourEntry extends HourLog {
  /** Id of the hour-log request the entry was submitted as */
  id: string;
  status: RequestStatus;
  /** Set when an admin left a note while reviewing */
  adminNote?: string;
}

/** What `useHoursEntries` returns; passed to the widget as one object */
export interface HoursStore {
  /** The signed-in user's entries, every status */
  entries: HourEntry[];
  /** Weekly / internship targets and internship dates (set by admins on Hours Log Configuration) */
  requirements: InternRequirements;
  /** True until entries and requirements have loaded */
  loading: boolean;
  /** Submits the log for admin approval. Resolves to an error message, or null on success. */
  logHours: (log: HourLog) => Promise<string | null>;
}
