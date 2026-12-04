import { MAX_INTERNSHIP_HOURS, MAX_WEEKLY_HOURS } from "@lib/internConfigApi";
import { formatPeriod, longDate } from "../hoursLog/utils";
import type { InternRequirementsPatch } from "./types";

/** Raw values of the bulk "set requirements" form; blank means "leave as is" */
export interface RequirementsFormValues {
  weeklyHours: string;
  internshipHours: string;
  /** `YYYY-MM-DD` from a date input, or "" */
  startDate: string;
  endDate: string;
}

export const EMPTY_REQUIREMENTS_FORM: RequirementsFormValues = {
  weeklyHours: "",
  internshipHours: "",
  startDate: "",
  endDate: "",
};

/** Parses an hours field; undefined when blank, NaN when invalid */
function parseHours(raw: string, max: number) {
  if (raw.trim() === "") return undefined;

  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= max ? value : NaN;
}

/**
 * Turns the form into the changes to apply. Blank fields are left out so each
 * intern keeps their current value. `error` explains the first invalid field.
 */
export function toRequirementsPatch(values: RequirementsFormValues): { patch: InternRequirementsPatch; error: string | null } {
  const patch: InternRequirementsPatch = {};

  const weekly = parseHours(values.weeklyHours, MAX_WEEKLY_HOURS);
  if (Number.isNaN(weekly)) return { patch, error: `Weekly hours must be between 0 and ${MAX_WEEKLY_HOURS}.` };
  if (weekly !== undefined) patch.weeklyHours = weekly;

  const internship = parseHours(values.internshipHours, MAX_INTERNSHIP_HOURS);
  if (Number.isNaN(internship)) return { patch, error: `Internship hours must be between 0 and ${MAX_INTERNSHIP_HOURS}.` };
  if (internship !== undefined) patch.internshipHours = internship;

  if (values.startDate) patch.startDate = values.startDate;
  if (values.endDate) patch.endDate = values.endDate;
  if (patch.startDate && patch.endDate && patch.endDate < patch.startDate) {
    return { patch, error: "The end date must be on or after the start date." };
  }

  return { patch, error: null };
}

/** Confirmation after saving, e.g. "Set 20h/week, 160h for the internship for 2 people." */
export function describeRequirementsPatch(patch: InternRequirementsPatch, count: number) {
  const parts: string[] = [];
  if (patch.weeklyHours !== undefined) parts.push(`${patch.weeklyHours}h/week`);
  if (patch.internshipHours !== undefined) parts.push(`${patch.internshipHours}h for the internship`);

  if (patch.startDate && patch.endDate) {
    parts.push(`internship dates ${formatPeriod({ startDate: patch.startDate, endDate: patch.endDate })}`);
  }
  else if (patch.startDate) parts.push(`start date ${longDate(patch.startDate)}`);
  else if (patch.endDate) parts.push(`end date ${longDate(patch.endDate)}`);

  return `Set ${parts.join(", ")} for ${count} ${count === 1 ? "person" : "people"}.`;
}
