import type { Ticket } from "../tickets/types";
import { authUser } from "./mockData";
import type { Todo } from "./types";

/**
 * Open tickets someone claimed or was assigned, as Team To-Do tasks:
 * - Claimed: the intern's own task
 * - Assigned: delegated from the admin / Intern Leader who assigned it
 *
 * The to-do list names the signed-in person `authUser`, so the signed-in
 * user's id (`myId`) maps to that name and their tickets count under "Mine".
 */
export function ticketTodos(tickets: Ticket[], myId: string): Todo[] {
  const nameOf = (id: string | undefined, name: string | undefined) => (id && id === myId ? authUser : name || "Someone");

  return tickets
    .filter((t) => t.status === "open" && t.assigneeId)
    .map((t) => {
      const assignee = nameOf(t.assigneeId, t.assigneeName);
      const author = t.assignedById ? nameOf(t.assignedById, t.assignedByName) : assignee;
      return {
        id: `ticket-${t.id}`,
        ticketId: t.id,
        text: `Fix ticket: ${t.title}`,
        done: false,
        author,
        assignee,
        priority: t.urgency,
        delegated: author !== assignee,
      };
    });
}
