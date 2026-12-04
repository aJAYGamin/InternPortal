import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import { localDateKey, longDayLabel } from "../features/availability/utils";
import { EVENT_KIND_LABELS } from "../features/schedule/mockData";
import type { EventAudience, EventInput, MyEvents, ScheduledEvent } from "../features/schedule/types";
import { eventError, eventTime, isInvited } from "../features/schedule/utils";
import { EVENTS_KEY, readList, writeList } from "./mockStore";
import { notifyUsers } from "./requestsApi";
import { delay, readSession, readUsers } from "./supabase";
import { readTitles } from "./titlesApi";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const displayName = (u: MockUser) => u.profile?.name || u.email;
const readEvents = () => readList<ScheduledEvent>(EVENTS_KEY);

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

/** Admins, and anyone an admin allowed on the Admin page */
const canCreate = (u: MockUser) => u.role === "admin" || !!u.canScheduleEvents;

/** Admins see every event; everyone else sees the ones they're invited to or added */
const canSee = (u: MockUser, e: ScheduledEvent) => u.role === "admin" || e.createdById === u.id || isInvited(e, u.id, u.titleId);

/** Ids of the activated accounts an audience covers */
function recipients(audience: EventAudience): string[] {
  const active = readUsers().filter((u) => u.role !== null);
  if (audience.kind === "everyone") return active.map((u) => u.id);
  if (audience.kind === "title") return active.filter((u) => u.role !== "admin" && u.titleId === audience.titleId).map((u) => u.id);
  return audience.people.map((p) => p.id);
}

/** The audience with names filled in, or why it's not valid */
function resolveAudience(input: EventInput["audience"]): EventAudience | AuthError {
  if (input.kind === "everyone") return { kind: "everyone" };
  if (input.kind === "title") {
    const title = readTitles().find((t) => t.id === input.titleId);
    return title ? { kind: "title", titleId: title.id, titleName: title.name } : fail("Choose a team", 400);
  }

  const users = readUsers().filter((u) => u.role !== null);
  const people = [...new Set(input.userIds)].map((id) => users.find((u) => u.id === id));
  if (people.length === 0 || people.some((p) => !p)) return fail("Choose who's invited", 400);
  return { kind: "people", people: people.flatMap((p) => (p ? [{ id: p.id, name: displayName(p) }] : [])) };
}

/** "Mon, Dec 7 · 9:00 AM – 10:00 AM · Room 2" */
const whenAndWhere = (e: ScheduledEvent) => [longDayLabel(e.date), eventTime(e), e.location].filter(Boolean).join(" · ");

/** The events the signed-in user can see, and whether they may add more */
async function listMyEvents(): Promise<Result<MyEvents>> {
  await delay(150);
  const me = signedIn();
  if (!me) return { data: { events: [], canCreate: false }, error: fail("Not signed in", 401) };

  return { data: { events: readEvents().filter((e) => canSee(me, e)), canCreate: canCreate(me) }, error: null };
}

/**
 * Admins and allowed users: adds an event or meeting. Everyone invited (but the
 * person adding it) gets a notice, which shows up pinned in their Announcements.
 */
async function createEvent(input: EventInput): Promise<Result<ScheduledEvent | null>> {
  await delay(300);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!canCreate(me)) return { data: null, error: fail("Only admins and people they allow can add events", 403) };

  const problem = eventError(input, localDateKey(new Date()));
  if (problem) return { data: null, error: fail(problem, 400) };

  const audience = resolveAudience(input.audience);
  if ("message" in audience) return { data: null, error: audience };

  const event: ScheduledEvent = {
    id: crypto.randomUUID(),
    kind: input.kind,
    title: input.title.trim(),
    date: input.date,
    start: input.start,
    end: input.end,
    location: input.location?.trim() || undefined,
    description: input.description?.trim() || undefined,
    audience,
    createdById: me.id,
    createdByName: displayName(me),
    createdAt: new Date().toISOString(),
  };
  writeList(EVENTS_KEY, [...readEvents(), event]);

  notifyUsers(
    recipients(audience).filter((id) => id !== me.id),
    {
      kind: event.kind,
      title: `New ${EVENT_KIND_LABELS[event.kind].toLowerCase()}: ${event.title}`,
      body: `${whenAndWhere(event)}. Added by ${event.createdByName}.${event.description ? ` ${event.description}` : ""}`,
    },
  );

  return { data: event, error: null };
}

/** The person who added it, or an admin: removes it and tells everyone invited */
async function cancelEvent(id: string): Promise<Result<null>> {
  await delay(250);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const event = readEvents().find((e) => e.id === id);
  if (!event) return { data: null, error: fail("Event not found", 404) };
  if (me.role !== "admin" && event.createdById !== me.id) {
    return { data: null, error: fail("Only the person who added it or an admin can cancel it", 403) };
  }

  writeList(EVENTS_KEY, readEvents().filter((e) => e.id !== id));
  notifyUsers(
    recipients(event.audience).filter((uid) => uid !== me.id),
    {
      kind: "eventCancelled",
      title: `Cancelled: ${event.title}`,
      body: `The ${EVENT_KIND_LABELS[event.kind].toLowerCase()} on ${whenAndWhere(event)} was cancelled by ${displayName(me)}.`,
    },
  );
  return { data: null, error: null };
}

export const scheduleApi = { listMyEvents, createEvent, cancelEvent };
