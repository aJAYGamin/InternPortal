import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import type { UserNotification } from "../features/requests/types";
import type { NewTicket, Ticket, TicketAssignee } from "../features/tickets/types";
import { canAssignTickets, isIntern } from "../features/login/utils";
import { NOTIFICATIONS_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";

/** Every ticket; hooks subscribe to it so claims and assignments show up live */
export const TICKETS_KEY = "mock-tickets";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const displayName = (u: MockUser) => u.profile?.name || u.email;

/**
 * The digital team = every activated portal account. A new ticket alerts all of
 * them except the reporter. Narrow this filter if tickets should only reach a
 * subset (e.g. admins or an IT group) once teams exist on user records.
 */
const digitalTeam = () => readUsers().filter((u) => u.role !== null);

/** Interns and Intern Leaders: the web development team that claims and fixes tickets */
const internTeam = () => readUsers().filter((u) => isIntern(u.role));

/** Keeps notice ids unique when several batches go out in the same millisecond */
let noticeSeq = 0;

/** Appends one notice per recipient (duplicates dropped) */
function notify(userIds: string[], notice: Omit<UserNotification, "id" | "userId" | "createdAt">) {
  const createdAt = new Date().toISOString();
  const added = [...new Set(userIds)].map((userId) => ({
    ...notice,
    id: Date.now() * 1000 + (noticeSeq++ % 1000),
    userId,
    createdAt,
  }));
  if (added.length) writeList(NOTIFICATIONS_KEY, [...readList<UserNotification>(NOTIFICATIONS_KEY), ...added]);
}

/** Ids of the intern team, minus `except` */
const internsExcept = (...except: (string | undefined)[]) =>
  internTeam()
    .map((u) => u.id)
    .filter((id) => !except.includes(id));

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

/** Any signed-in user can report an issue; the rest of the team is notified */
async function submitTicket(input: NewTicket): Promise<Result<Ticket | null>> {
  await delay(300);

  const session = readSession();
  const me = session && readUsers().find((u) => u.id === session.user.id);
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) return { data: null, error: fail("Give the issue a short title", 400) };
  if (!description) return { data: null, error: fail("Describe what is going wrong", 400) };

  const ticket: Ticket = {
    id: crypto.randomUUID(),
    authorId: me.id,
    authorName: displayName(me),
    authorEmail: me.email,
    title,
    description,
    category: input.category,
    urgency: input.urgency,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  writeList(TICKETS_KEY, [...readList<Ticket>(TICKETS_KEY), ticket]);

  const urgent = ticket.urgency === "high" ? "Urgent: " : "";
  notify(
    digitalTeam()
      .filter((u) => u.id !== me.id)
      .map((u) => u.id),
    {
      kind: "ticket",
      title: `${urgent}${ticket.authorName} needs tech help`,
      body: `[${ticket.category}] ${ticket.title} — ${ticket.description} Open the Tickets page to help out.`,
    },
  );

  return { data: ticket, error: null };
}

/** Tickets are shared with the whole team. Newest first. */
async function listTickets(): Promise<Result<Ticket[]>> {
  await delay(200);
  if (!readSession()) return { data: [], error: fail("Not signed in", 401) };

  return { data: [...readList<Ticket>(TICKETS_KEY)].reverse(), error: null };
}

/** Interns and Intern Leaders tickets can be assigned to, sorted by name */
async function listAssignees(): Promise<Result<TicketAssignee[]>> {
  await delay(200);
  if (!readSession()) return { data: [], error: fail("Not signed in", 401) };

  const people = internTeam()
    .map((u) => ({ id: u.id, name: displayName(u), email: u.email }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { data: people, error: null };
}

/** The open ticket `id` with the full list, or why it can't be changed */
function findOpenTicket(id: string): { tickets: Ticket[]; ticket: Ticket } | { error: AuthError } {
  const tickets = readList<Ticket>(TICKETS_KEY);
  const ticket = tickets.find((t) => t.id === id);
  if (!ticket || ticket.status !== "open") return { error: fail("Ticket not found or already resolved", 404) };
  return { tickets, ticket };
}

/**
 * Interns only: take an unassigned open ticket. The rest of the intern team is
 * told who is on it.
 */
async function claimTicket(id: string): Promise<Result<Ticket | null>> {
  await delay(300);

  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!isIntern(me.role)) return { data: null, error: fail("Only interns can claim tickets", 403) };

  const found = findOpenTicket(id);
  if ("error" in found) return { data: null, error: found.error };
  const { tickets, ticket } = found;
  if (ticket.assigneeId) return { data: null, error: fail(`${ticket.assigneeName} is already working on this ticket`, 409) };

  const claimed: Ticket = {
    ...ticket,
    assigneeId: me.id,
    assigneeName: displayName(me),
    assignedById: undefined,
    assignedByName: undefined,
    assignedAt: new Date().toISOString(),
  };
  writeList(TICKETS_KEY, tickets.map((t) => (t.id === id ? claimed : t)));

  notify(internsExcept(me.id), {
    kind: "ticketClaimed",
    title: `${claimed.assigneeName} claimed a ticket`,
    body: `"${ticket.title}" [${ticket.category}] is now being handled by ${claimed.assigneeName}.`,
  });

  return { data: claimed, error: null };
}

/**
 * Admins and Intern Leaders: give an open ticket to an intern (or move it to
 * another one). The assignee gets a personal notice; the rest of the intern
 * team is told who has it.
 */
async function assignTicket(id: string, assigneeId: string): Promise<Result<Ticket | null>> {
  await delay(300);

  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!canAssignTickets(me.role)) return { data: null, error: fail("Only admins and Intern Leaders can assign tickets", 403) };

  const assignee = internTeam().find((u) => u.id === assigneeId);
  if (!assignee) return { data: null, error: fail("Tickets can only be assigned to interns", 400) };

  const found = findOpenTicket(id);
  if ("error" in found) return { data: null, error: found.error };
  const { tickets, ticket } = found;
  if (ticket.assigneeId === assignee.id) {
    return { data: null, error: fail(`This ticket is already assigned to ${displayName(assignee)}`, 409) };
  }

  const assigned: Ticket = {
    ...ticket,
    assigneeId: assignee.id,
    assigneeName: displayName(assignee),
    assignedById: me.id,
    assignedByName: displayName(me),
    assignedAt: new Date().toISOString(),
  };
  writeList(TICKETS_KEY, tickets.map((t) => (t.id === id ? assigned : t)));

  if (assignee.id !== me.id) {
    notify([assignee.id], {
      kind: "ticketAssigned",
      title: "You were assigned a ticket",
      body: `${assigned.assignedByName} assigned you "${ticket.title}" [${ticket.category}]. Open the Tickets page to fix it.`,
    });
  }
  notify(internsExcept(me.id, assignee.id), {
    kind: "ticketAssigned",
    title: `Ticket assigned to ${assigned.assigneeName}`,
    body: `${assigned.assignedByName} assigned "${ticket.title}" [${ticket.category}] to ${assigned.assigneeName}.`,
  });

  return { data: assigned, error: null };
}

/**
 * Hands an open ticket back so anyone can claim it again:
 * - The assignee can unclaim it (whether they claimed it or it was assigned to them)
 * - Admins and Intern Leaders can unassign whoever has it
 * The rest of the intern team (and the admin who assigned it) hear that it's open again;
 * when someone else did it, the former assignee is told they were taken off it.
 */
async function unclaimTicket(id: string): Promise<Result<Ticket | null>> {
  await delay(300);

  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const found = findOpenTicket(id);
  if ("error" in found) return { data: null, error: found.error };
  const { tickets, ticket } = found;
  if (!ticket.assigneeId) return { data: null, error: fail("No one is working on this ticket", 409) };

  const isAssignee = ticket.assigneeId === me.id;
  if (!isAssignee && !canAssignTickets(me.role)) {
    return { data: null, error: fail("Only the assignee, an admin or an Intern Leader can unclaim this ticket", 403) };
  }

  const released: Ticket = {
    ...ticket,
    assigneeId: undefined,
    assigneeName: undefined,
    assignedById: undefined,
    assignedByName: undefined,
    assignedAt: undefined,
  };
  writeList(TICKETS_KEY, tickets.map((t) => (t.id === id ? released : t)));

  const by = displayName(me);
  if (!isAssignee) {
    notify([ticket.assigneeId], {
      kind: "ticketUnclaimed",
      title: "You were taken off a ticket",
      body: `${by} unassigned you from "${ticket.title}" [${ticket.category}]. It's open for anyone to claim.`,
    });
  }
  notify(
    [...internsExcept(me.id, ticket.assigneeId), ...(ticket.assignedById ? [ticket.assignedById] : [])].filter(
      (uid) => uid !== me.id && uid !== ticket.assigneeId,
    ),
    {
      kind: "ticketUnclaimed",
      title: isAssignee ? `${by} unclaimed a ticket` : `${by} unassigned ${ticket.assigneeName}`,
      body: `"${ticket.title}" [${ticket.category}] is open again — claim it if you can help.`,
    },
  );

  return { data: released, error: null };
}

/**
 * The assignee only (an unassigned ticket has to be claimed first): closing a
 * ticket requires a note on what's new after the fix. The reporter, the rest
 * of the intern team and whoever assigned it are notified.
 */
async function resolveTicket(id: string, note: string): Promise<Result<Ticket | null>> {
  await delay(300);

  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (!isIntern(me.role)) return { data: null, error: fail("Only interns can resolve tickets", 403) };

  const resolutionNote = note.trim();
  if (!resolutionNote) return { data: null, error: fail("Describe what's new after the fix", 400) };

  const found = findOpenTicket(id);
  if ("error" in found) return { data: null, error: found.error };
  const { tickets, ticket } = found;
  if (!ticket.assigneeId) return { data: null, error: fail("Claim this ticket before resolving it", 409) };
  if (ticket.assigneeId !== me.id) {
    return { data: null, error: fail(`This ticket is assigned to ${ticket.assigneeName}`, 403) };
  }

  const resolved: Ticket = {
    ...ticket,
    status: "resolved",
    resolvedAt: new Date().toISOString(),
    resolvedByName: displayName(me),
    resolutionNote,
  };
  writeList(TICKETS_KEY, tickets.map((t) => (t.id === id ? resolved : t)));

  if (ticket.authorId !== me.id) {
    notify([ticket.authorId], {
      kind: "ticketResolved",
      title: "Your ticket was resolved",
      body: `${resolved.resolvedByName} fixed "${ticket.title}". What's new: ${resolutionNote} If it's still broken, open a new ticket.`,
    });
  }

  // The rest of the intern team, plus an admin who assigned it (the reporter already got their own notice)
  const recipients = [...internsExcept(me.id), ...(ticket.assignedById ? [ticket.assignedById] : [])].filter(
    (uid) => uid !== me.id && uid !== ticket.authorId,
  );
  notify(recipients, {
    kind: "ticketResolved",
    title: `${resolved.resolvedByName} completed a ticket`,
    body: `"${ticket.title}" [${ticket.category}] is resolved. What's new: ${resolutionNote}`,
  });

  return { data: resolved, error: null };
}

export const ticketsApi = {
  submitTicket,
  listTickets,
  listAssignees,
  claimTicket,
  unclaimTicket,
  assignTicket,
  resolveTicket,
};
