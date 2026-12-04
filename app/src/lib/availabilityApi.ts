import type { AuthError } from "./supabase.types";
import type { Availability, AvailabilityOverride, OverrideInput, PersonAvailability, WeekSchedule } from "../features/availability/types";
import { emptyWeek, isWeekSchedule, localDateKey, overrideError, sortRanges, weekErrors } from "../features/availability/utils";
import { AVAILABILITY_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";
import { titleName } from "./titlesApi";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

const readAll = () => readList<Availability>(AVAILABILITY_KEY);

/** The user's record, or an empty one (unavailable every day, no exceptions) */
function recordFor(userId: string): Availability {
  return readAll().find((a) => a.userId === userId) ?? { userId, weekly: emptyWeek(), overrides: [], updatedAt: null };
}

function save(record: Availability) {
  writeList(AVAILABILITY_KEY, [...readAll().filter((a) => a.userId !== record.userId), record]);
  return record;
}

/** Every signed-in user (any role) manages their own availability */
async function getMyAvailability(): Promise<Result<Availability | null>> {
  await delay(150);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  return { data: recordFor(me.id), error: null };
}

/** Replaces the repeating weekly schedule */
async function saveWeekly(weekly: WeekSchedule): Promise<Result<Availability | null>> {
  await delay(250);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!isWeekSchedule(weekly)) return { data: null, error: fail("Send hours for all 7 days", 400) };

  const problems = Object.values(weekErrors(weekly));
  if (problems.length) return { data: null, error: fail(problems[0], 400) };

  const record = recordFor(me.id);
  return {
    data: save({ ...record, weekly: weekly.map((day) => sortRanges(day)), updatedAt: new Date().toISOString() }),
    error: null,
  };
}

/** Adds an exception for a date; one already on that date is replaced */
async function saveOverride(input: OverrideInput): Promise<Result<AvailabilityOverride | null>> {
  await delay(250);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const problem = overrideError(input, localDateKey(new Date()));
  if (problem) return { data: null, error: fail(problem, 400) };

  const override: AvailabilityOverride = {
    id: crypto.randomUUID(),
    date: input.date,
    kind: input.kind,
    ranges: input.kind === "off" ? [] : sortRanges(input.ranges),
    note: input.note?.trim() || undefined,
  };
  const record = recordFor(me.id);
  save({ ...record, overrides: [...record.overrides.filter((o) => o.date !== input.date), override] });
  return { data: override, error: null };
}

async function removeOverride(id: string): Promise<Result<null>> {
  await delay(150);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const record = recordFor(me.id);
  if (!record.overrides.some((o) => o.id === id)) return { data: null, error: fail("Exception not found", 404) };
  save({ ...record, overrides: record.overrides.filter((o) => o.id !== id) });
  return { data: null, error: null };
}

/**
 * Everyone's availability (activated accounts), sorted by name, so people can find
 * a time that works. Exception notes stay private to their owner.
 */
async function listTeamAvailability(): Promise<Result<PersonAvailability[]>> {
  await delay(200);
  const me = signedIn();
  if (!me) return { data: [], error: fail("Not signed in", 401) };

  const people = readUsers()
    .filter((u) => u.role !== null)
    .map((u): PersonAvailability => {
      const record = recordFor(u.id);
      const isMe = u.id === me.id;
      return {
        userId: u.id,
        name: u.profile?.name || u.email,
        email: u.email,
        isAdmin: u.role === "admin",
        titleId: u.role === "admin" ? null : u.titleId,
        titleName: u.role === "admin" ? "Admins" : titleName(u.titleId) || "No title",
        isMe,
        weekly: record.weekly,
        overrides: isMe ? record.overrides : record.overrides.map((o) => ({ ...o, note: undefined })),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return { data: people, error: null };
}

export const availabilityApi = { getMyAvailability, saveWeekly, saveOverride, removeOverride, listTeamAvailability };
