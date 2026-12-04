import type { HourLog } from "./types";
import { dateKey, getWeekDates } from "./utils";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Today's local date key. Pinned to noon like `getWeekDates`, so it can't land on
 * tomorrow's UTC date (e.g. Sunday evening in the Americas would read as Monday).
 */
export const TODAY = dateKey(new Date(new Date().setHours(12, 0, 0, 0)));

export const thisWeek = getWeekDates(new Date());
const lastWeek = getWeekDates(new Date(Date.now() - WEEK_MS));
const twoWeeksAgo = getWeekDates(new Date(Date.now() - 2 * WEEK_MS));

/** Demo intern (maya@portal.com in `login/mockData`) whose already-approved hours seed the log */
export const DEMO_INTERN_ID = "8f1c2a4e-0003";

/** Seeded as approved hour-log requests for `DEMO_INTERN_ID` until the first request is saved */
export const INITIAL_HOURS: HourLog[] = [
  { date: twoWeeksAgo[0], project: "Onboarding", description: "Orientation and program overview", hours: 4 },
  { date: twoWeeksAgo[1], project: "Engineering", description: "Shadowed the platform team", hours: 5.5 },
  { date: twoWeeksAgo[3], project: "Learning", description: "Completed technical onboarding modules", hours: 6.5 },
  { date: lastWeek[0], project: "Engineering", description: "Paired on the account settings flow", hours: 5 },
  { date: lastWeek[2], project: "Team Meetings", description: "Design critique and sprint planning", hours: 3.5 },
  { date: lastWeek[4], project: "Engineering", description: "Resolved onboarding portal UI issues", hours: 7.5 },
  { date: thisWeek[0], project: "Onboarding", description: "Completed HR paperwork and IT setup", hours: 3 },
  { date: thisWeek[0], project: "Team Meetings", description: "Intern kickoff session", hours: 1.5 },
  { date: thisWeek[1], project: "Engineering", description: "Reviewed codebase and style guidelines", hours: 4 },
  { date: thisWeek[1], project: "Team Meetings", description: "Mentor 1:1 intro call", hours: 0.5 },
  { date: TODAY, project: "Engineering", description: "Set up local dev environment", hours: 2.5 },
];

export const PROJECTS = ["Engineering", "Design", "Product", "Research", "Learning", "Onboarding", "Team Meetings", "Admin", "Other"]

export const DAY_LABELS: Record<string, string> = { 0: "Mon", 1: "Tue", 2: "Wed", 3: "Thu", 4: "Fri" }

/** Weekly target for interns an admin hasn't configured yet (see Hours Log Configuration) */
export const DEFAULT_WEEKLY_REQUIREMENT = 16

/** Whole-internship target for interns an admin hasn't configured yet (placeholder until the program sets one) */
export const DEFAULT_INTERNSHIP_REQUIREMENT = 160

/** Most hours a single log can claim */
export const MAX_HOURS_PER_LOG = 24
