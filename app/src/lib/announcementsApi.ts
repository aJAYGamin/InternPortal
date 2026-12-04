import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import { ANNOUNCEMENTS } from "../features/announcements/mockData";
import type { Announcement, MyAnnouncements, NewAnnouncement, StoredAnnouncement } from "../features/announcements/types";
import { audienceLabel, audienceTeams } from "../features/announcements/utils";
import { ANNOUNCEMENTS_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";
import { readTitles } from "./titlesApi";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

/** The built-in announcements are for everyone */
const SEED: StoredAnnouncement[] = ANNOUNCEMENTS.map((a) => ({ ...a, recipientIds: null, createdById: null }));
const readAnnouncements = () => readList<StoredAnnouncement>(ANNOUNCEMENTS_KEY, SEED);

const displayName = (u: MockUser) => u.profile?.name || u.email;

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

/** Admins, and anyone an admin allowed on the Users page */
const canPost = (u: MockUser) => u.role === "admin" || !!u.canPostAnnouncements;

/** Admins see every announcement; everyone else sees the ones sent to everyone or to them, and their own */
const canSee = (u: MockUser, a: StoredAnnouncement) =>
  u.role === "admin" || a.recipientIds === null || a.createdById === u.id || a.recipientIds.includes(u.id);

/** What the page gets: the announcement without the list of who may see it */
function toAnnouncement(a: StoredAnnouncement): Announcement {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    date: a.date,
    tag: a.tag,
    pinned: a.pinned,
    postedBy: a.postedBy,
    audience: a.audience,
  };
}

/** The announcements the signed-in user can see, newest first, and whether they may post */
async function listMyAnnouncements(): Promise<Result<MyAnnouncements>> {
  await delay(120);
  const me = signedIn();
  if (!me) return { data: { announcements: [], canPost: false }, error: fail("Not signed in", 401) };

  const announcements = readAnnouncements()
    .filter((a) => canSee(me, a))
    .map(toAnnouncement);
  return { data: { announcements, canPost: canPost(me) }, error: null };
}

/**
 * Admins and allowed users: posts an announcement to the people chosen. Choosing everyone
 * saves it for everyone, so people who join later see it too.
 */
async function postAnnouncement(input: NewAnnouncement): Promise<Result<Announcement | null>> {
  await delay(250);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!canPost(me)) return { data: null, error: fail("Only admins and people they allow can post announcements", 403) };

  const title = input.title.trim();
  if (!title) return { data: null, error: fail("Add a title", 400) };

  // Everyone the poster could pick: every activated account but their own
  const others = readUsers().filter((u) => u.id !== me.id && u.role !== null);
  const ids = [...new Set(input.recipientIds)];
  if (ids.length === 0) return { data: null, error: fail("Choose who should see it", 400) };
  if (ids.some((id) => !others.some((u) => u.id === id))) {
    return { data: null, error: fail("Someone you chose no longer has an account. Choose again.", 400) };
  }

  const titles = readTitles();
  const teams = audienceTeams(
    others.map((u) => {
      const titleId = u.role !== "admin" ? u.titleId : null;
      return { id: u.id, name: displayName(u), titleId, titleName: titles.find((t) => t.id === titleId)?.name ?? "" };
    }),
  );
  const audience = audienceLabel(ids, teams);

  const announcement: StoredAnnouncement = {
    id: Date.now(),
    title,
    body: input.body.trim(),
    tag: input.tag || "General",
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    postedBy: displayName(me),
    audience,
    recipientIds: audience === "Everyone" ? null : ids,
    createdById: me.id,
  };
  writeList(ANNOUNCEMENTS_KEY, [announcement, ...readAnnouncements()]);

  return { data: toAnnouncement(announcement), error: null };
}

export const announcementsApi = { listMyAnnouncements, postAnnouncement };
