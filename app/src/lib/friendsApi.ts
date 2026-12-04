import type { AuthError } from "./supabase.types";
import type { FriendInvitation, Worker } from "../features/friends/types";
import { INITIAL_INVITATIONS, MAX_INVITE_MESSAGE, MOCK_WORKERS } from "../features/friends/mockData";
import { connectionWith } from "../features/friends/utils";
import { readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";
import { titleName } from "./titlesApi";

/** Every friend invitation, any status */
export const FRIEND_INVITATIONS_KEY = "mock-friend-invitations";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const readInvitations = () => readList<FriendInvitation>(FRIEND_INVITATIONS_KEY, INITIAL_INVITATIONS);

/** The directory: mock coworkers plus activated portal accounts that have a name */
function allWorkers(): Worker[] {
  const accounts = readUsers()
    .filter((u) => u.role !== null && u.profile?.name)
    .map((u) => ({ id: u.id, name: u.profile?.name ?? u.email, email: u.email, title: titleName(u.titleId) || undefined }));

  return [...MOCK_WORKERS, ...accounts];
}

/** The signed-in user as a worker (named by email until their profile is complete) */
function me(): Worker | null {
  const session = readSession();
  const user = session && readUsers().find((u) => u.id === session.user.id);
  return user ? { id: user.id, name: user.profile?.name || user.email, email: user.email } : null;
}

/** Everyone the signed-in user could add, sorted by name then email */
async function listWorkers(): Promise<Result<Worker[]>> {
  await delay(200);
  const self = me();
  if (!self) return { data: [], error: fail("Not signed in", 401) };

  const workers = allWorkers()
    .filter((w) => w.id !== self.id)
    .sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email));

  return { data: workers, error: null };
}

/** Invitations the signed-in user sent or received, newest first */
async function listInvitations(): Promise<Result<FriendInvitation[]>> {
  await delay(200);
  const self = me();
  if (!self) return { data: [], error: fail("Not signed in", 401) };

  const mine = readInvitations().filter((i) => i.from.id === self.id || i.to.id === self.id);
  return { data: mine.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), error: null };
}

/** Sends a friend invitation to `toId`. The worker is required; the note is optional. */
async function sendInvitation(toId: string, message?: string): Promise<Result<FriendInvitation | null>> {
  await delay(300);
  const self = me();
  if (!self) return { data: null, error: fail("Not signed in", 401) };
  if (!toId) return { data: null, error: fail("Choose who you want to add", 400) };
  if (toId === self.id) return { data: null, error: fail("You can't add yourself", 400) };

  const to = allWorkers().find((w) => w.id === toId);
  if (!to) return { data: null, error: fail("That worker wasn't found", 404) };

  const note = message?.trim() ?? "";
  if (note.length > MAX_INVITE_MESSAGE) {
    return { data: null, error: fail(`Keep the message under ${MAX_INVITE_MESSAGE} characters`, 400) };
  }

  const invitations = readInvitations();
  const connection = connectionWith(to.id, self.id, invitations);
  if (connection === "friend") return { data: null, error: fail(`You and ${to.name} are already friends`, 409) };
  if (connection === "sent") return { data: null, error: fail(`You already invited ${to.name}`, 409) };
  if (connection === "received") {
    return { data: null, error: fail(`${to.name} already invited you — accept it from your invitations`, 409) };
  }

  const invitation: FriendInvitation = {
    id: crypto.randomUUID(),
    from: self,
    to,
    ...(note && { message: note }),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  writeList(FRIEND_INVITATIONS_KEY, [...invitations, invitation]);

  return { data: invitation, error: null };
}

/** Recipient only: accept or decline a pending invitation */
async function respondToInvitation(id: string, accept: boolean): Promise<Result<FriendInvitation | null>> {
  await delay(300);
  const self = me();
  if (!self) return { data: null, error: fail("Not signed in", 401) };

  const invitations = readInvitations();
  const invitation = invitations.find((i) => i.id === id);
  if (!invitation || invitation.to.id !== self.id || invitation.status !== "pending") {
    return { data: null, error: fail("Invitation not found or already answered", 404) };
  }

  const answered: FriendInvitation = {
    ...invitation,
    status: accept ? "accepted" : "declined",
    respondedAt: new Date().toISOString(),
  };
  writeList(FRIEND_INVITATIONS_KEY, invitations.map((i) => (i.id === id ? answered : i)));

  return { data: answered, error: null };
}

export const friendsApi = { listWorkers, listInvitations, sendInvitation, respondToInvitation };
