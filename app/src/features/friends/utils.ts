import type { Connection, FriendInvitation, Worker } from "./types";

/** Workers whose name contains `query` (case-insensitive); nothing until something is typed */
export function searchWorkers(workers: Worker[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  return workers.filter((w) => w.name.toLowerCase().includes(q));
}

/** Whether `workerId` is already a friend of `myId`, or an invitation is waiting either way */
export function connectionWith(workerId: string, myId: string, invitations: FriendInvitation[]): Connection {
  const between = invitations.filter(
    (i) => (i.from.id === myId && i.to.id === workerId) || (i.from.id === workerId && i.to.id === myId),
  );

  if (between.some((i) => i.status === "accepted")) return "friend";
  const pending = between.find((i) => i.status === "pending");
  if (!pending) return "none";

  return pending.from.id === myId ? "sent" : "received";
}

/** Labels for search results the user can't invite again */
export const CONNECTION_LABELS: Record<Exclude<Connection, "none">, string> = {
  friend: "Friends",
  sent: "Invite sent",
  received: "Invited you",
};

/** e.g. "Nov 29" */
export const inviteDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
