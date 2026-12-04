import type { TimeRange } from "../availability/types";

/** An event is for a group (a talk, a social); a meeting is a working session */
export type EventKind = "event" | "meeting";

/** Who an event is for. Names are kept with it so the list can show them without another lookup. */
export type EventAudience =
  | { kind: "everyone" }
  | { kind: "title"; titleId: string; titleName: string }
  | { kind: "people"; people: { id: string; name: string }[] };

export type AudienceKind = EventAudience["kind"];

/** An event or meeting added on the Schedule page */
export interface ScheduledEvent extends TimeRange {
  id: string;
  kind: EventKind;
  title: string;
  /** `YYYY-MM-DD`, local time */
  date: string;
  location?: string;
  description?: string;
  audience: EventAudience;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

/** What the form sends; the audience names are filled in by the API */
export interface EventInput extends TimeRange {
  kind: EventKind;
  title: string;
  date: string;
  location?: string;
  description?: string;
  audience: { kind: "everyone" } | { kind: "title"; titleId: string } | { kind: "people"; userIds: string[] };
}

/** The signed-in user's events plus whether they may add new ones */
export interface MyEvents {
  events: ScheduledEvent[];
  /** Admins, and users an admin allowed to add events */
  canCreate: boolean;
}

/** Schedule page tabs: events + team availability, and the user's own availability */
export type ScheduleTab = "schedule" | "availability";

/** A team the event form and the availability grid can pick */
export interface TeamOption {
  id: string;
  name: string;
}
