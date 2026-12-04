import type { AuthError } from "./supabase.types";
import { DEFAULT_INTERNSHIP_REQUIREMENT, DEFAULT_WEEKLY_REQUIREMENT } from "../features/hoursLog/mockData";
import { isDateKey } from "../features/hoursLog/utils";
import type { InternConfig, InternRequirements, InternRequirementsPatch } from "../features/internConfig/types";
import { logsHours } from "../features/login/utils";
import { readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";
import { titleName } from "./titlesApi";

/** Per-intern targets and dates */
const INTERN_CONFIG_KEY = "mock-intern-config";

/** Weekly-only targets saved before internship dates existed; still read so they aren't lost */
const LEGACY_WEEKLY_HOURS_KEY = "mock-weekly-hours";

/** Upper bound for a weekly target, so a typo can't set e.g. 400h */
export const MAX_WEEKLY_HOURS = 80;

/** Upper bound for a whole-internship target */
export const MAX_INTERNSHIP_HOURS = 2000;

interface InternConfigRow extends InternRequirements {
  userId: string;
}

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });
const isAdmin = () => readSession()?.user.role === "admin";

export const DEFAULT_REQUIREMENTS: InternRequirements = {
  weeklyHours: DEFAULT_WEEKLY_REQUIREMENT,
  internshipHours: DEFAULT_INTERNSHIP_REQUIREMENT,
  startDate: null,
  endDate: null,
};

function rowsByUser(): Map<string, InternRequirements> {
  const rows = new Map(readList<InternConfigRow>(INTERN_CONFIG_KEY).map(({ userId, ...req }) => [userId, req]));

  for (const { userId, hours } of readList<{ userId: string; hours: number }>(LEGACY_WEEKLY_HOURS_KEY)) {
    if (!rows.has(userId)) rows.set(userId, { ...DEFAULT_REQUIREMENTS, weeklyHours: hours });
  }

  return rows;
}

/** A user's targets and dates; defaults for anyone an admin hasn't configured */
export function requirementsFor(userId: string): InternRequirements {
  return rowsByUser().get(userId) ?? DEFAULT_REQUIREMENTS;
}

const outOfRange = (value: number | undefined, max: number) =>
  value !== undefined && (!Number.isFinite(value) || value < 0 || value > max);

const badDate = (value: string | null | undefined) => typeof value === "string" && !isDateKey(value);

/** Admin only: every account that logs hours (interns, Intern Leaders, NorthStar) with their targets and dates, sorted by name */
async function listInterns(): Promise<Result<InternConfig[]>> {
  await delay(200);
  if (!isAdmin()) return { data: [], error: fail("Only admins can view intern configuration", 403) };

  const rows = rowsByUser();
  const interns = readUsers()
    .filter((u) => logsHours(u.role))
    .map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role ?? "intern",
      name: u.profile?.name ?? "",
      title: titleName(u.titleId),
      department: u.department,
      ...(rows.get(u.id) ?? DEFAULT_REQUIREMENTS),
    }))
    .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));

  return { data: interns, error: null };
}

/**
 * Admin only: applies the same changes to one or many interns / NorthStar members. Fields left out of
 * `patch` keep each intern's current value. Resolves to each intern's new settings.
 */
async function updateInterns(
  userIds: string[],
  patch: InternRequirementsPatch,
): Promise<Result<Record<string, InternRequirements> | null>> {
  await delay(300);
  if (!isAdmin()) return { data: null, error: fail("Only admins can change intern configuration", 403) };
  if (userIds.length === 0) return { data: null, error: fail("Select at least one intern", 400) };
  if (Object.values(patch).every((v) => v === undefined)) return { data: null, error: fail("Nothing to change", 400) };

  if (outOfRange(patch.weeklyHours, MAX_WEEKLY_HOURS)) {
    return { data: null, error: fail(`Weekly hours must be between 0 and ${MAX_WEEKLY_HOURS}`, 400) };
  }
  if (outOfRange(patch.internshipHours, MAX_INTERNSHIP_HOURS)) {
    return { data: null, error: fail(`Internship hours must be between 0 and ${MAX_INTERNSHIP_HOURS}`, 400) };
  }
  if (badDate(patch.startDate) || badDate(patch.endDate)) return { data: null, error: fail("Enter a valid date", 400) };

  const configurable = new Set(readUsers().filter((u) => logsHours(u.role)).map((u) => u.id));
  if (userIds.some((id) => !configurable.has(id))) {
    return { data: null, error: fail("Only interns and NorthStar members can be configured", 400) };
  }

  const rows = rowsByUser();
  const updated: Record<string, InternRequirements> = {};
  for (const id of userIds) {
    const next = { ...(rows.get(id) ?? DEFAULT_REQUIREMENTS) };
    // Assign field by field so an explicit `undefined` in the patch never wipes a value
    if (patch.weeklyHours !== undefined) next.weeklyHours = patch.weeklyHours;
    if (patch.internshipHours !== undefined) next.internshipHours = patch.internshipHours;
    if (patch.startDate !== undefined) next.startDate = patch.startDate;
    if (patch.endDate !== undefined) next.endDate = patch.endDate;

    // Checked per intern: setting only one date must still fit the other one they already have
    if (next.startDate && next.endDate && next.endDate < next.startDate) {
      const count = userIds.length;
      return {
        data: null,
        error: fail(
          count === 1
            ? "The end date must be on or after the start date"
            : "The end date must be on or after the start date for every selected intern",
          400,
        ),
      };
    }
    updated[id] = next;
  }

  const targets = new Set(userIds);
  const kept = readList<InternConfigRow>(INTERN_CONFIG_KEY).filter((r) => !targets.has(r.userId));
  writeList(INTERN_CONFIG_KEY, [...kept, ...userIds.map((userId) => ({ userId, ...updated[userId] }))]);

  return { data: updated, error: null };
}

/** The signed-in user's own targets and internship dates (defaults when an admin hasn't set them) */
async function getMyRequirements(): Promise<Result<InternRequirements>> {
  const me = readSession()?.user;
  if (!me) return { data: DEFAULT_REQUIREMENTS, error: fail("Not signed in", 401) };

  return { data: requirementsFor(me.id), error: null };
}

export const internConfigApi = { listInterns, updateInterns, getMyRequirements };
