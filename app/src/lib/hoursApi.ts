import type { AuthError } from "./supabase.types";
import type { HourEntry, HourLog } from "../features/hoursLog/types";
import { logsHours } from "../features/login/utils";
import type { HoursLogRequest } from "../features/requests/types";
import { MAX_HOURS_PER_LOG } from "../features/hoursLog/mockData";
import { formatPeriod, isDateKey, isInPeriod } from "../features/hoursLog/utils";
import { requirementsFor } from "./internConfigApi";
import { displayName, readRequests, refreshHoursDigest, writeRequests } from "./requestsApi";
import { delay, readSession, readUsers } from "./supabase";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const toEntry = ({ id, status, adminNote, log }: HoursLogRequest): HourEntry => ({ ...log, id, status, adminNote });

/** The signed-in intern's / NorthStar's logged hours, every status, oldest first */
async function listMyHours(): Promise<Result<HourEntry[]>> {
  await delay(200);

  const me = readSession()?.user;
  if (!me) return { data: [], error: fail("Not signed in", 401) };
  if (!logsHours(me.role)) return { data: [], error: fail("Only interns and NorthStar log hours", 403) };

  const mine = readRequests().filter((r): r is HoursLogRequest => r.type === "hours" && r.userId === me.id);
  return { data: mine.map(toEntry), error: null };
}

/**
 * Logs hours as an hour-log request. It stays pending (and doesn't count toward
 * the requirements) until an admin approves it in Request History; the admins'
 * "waiting for approval" notice is updated. Only interns and NorthStar can log hours.
 *
 * Only days inside the intern's internship (set on Hours Log Configuration) can be logged.
 */
async function logHours(input: HourLog): Promise<Result<HourEntry | null>> {
  await delay(300);

  const session = readSession();
  const me = session && readUsers().find((u) => u.id === session.user.id);
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!logsHours(me.role)) return { data: null, error: fail("Only interns and NorthStar log hours", 403) };

  const description = input.description.trim();
  const project = input.project.trim();
  if (!description) return { data: null, error: fail("Describe what you worked on", 400) };
  if (!project) return { data: null, error: fail("Pick a project", 400) };
  if (!Number.isFinite(input.hours) || input.hours <= 0 || input.hours > MAX_HOURS_PER_LOG) {
    return { data: null, error: fail(`Hours must be more than 0 and at most ${MAX_HOURS_PER_LOG}`, 400) };
  }
  if (!isDateKey(input.date)) return { data: null, error: fail("Pick a valid day", 400) };

  const period = requirementsFor(me.id);
  if (!isInPeriod(input.date, period)) {
    return { data: null, error: fail(`Hours can only be logged during your internship (${formatPeriod(period)})`, 400) };
  }

  const request: HoursLogRequest = {
    id: crypto.randomUUID(),
    type: "hours",
    userId: me.id,
    userEmail: me.email,
    userName: displayName(me),
    submittedAt: new Date().toISOString(),
    status: "pending",
    log: { date: input.date, project, description, hours: input.hours },
  };
  writeRequests([...readRequests(), request]);

  refreshHoursDigest(true);

  return { data: toEntry(request), error: null };
}

export const hoursApi = { listMyHours, logHours };
