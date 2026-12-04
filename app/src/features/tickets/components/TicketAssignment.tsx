import { useState } from "react";
import { cn } from "@lib/cn";
import { inputClass, primaryButtonClass } from "@styles/ui";
import { formatDate } from "../../requests/utils";
import type { Ticket, TicketAssignee } from "../types";

interface TicketAssignmentProps {
  ticket: Ticket;
  myId: string;
  /** Interns and Intern Leaders can claim an unassigned ticket */
  canClaim: boolean;
  /** Admins and Intern Leaders can assign / reassign */
  canAssign: boolean;
  assignees: TicketAssignee[];
  onClaim: (id: string) => Promise<boolean>;
  /** Hands the ticket back (assignee) or unassigns it (admin / Intern Leader) */
  onUnclaim: (id: string) => Promise<boolean>;
  onAssign: (id: string, assigneeId: string) => Promise<boolean>;
}

/**
 * Who is working on an open ticket, plus:
 * - "Claim ticket" for interns while no one has it
 * - "Unclaim" for the assignee, to hand it back
 * - "Assign to …" for admins and Intern Leaders (also used to reassign), plus "Unassign"
 */
export default function TicketAssignment({
  ticket,
  myId,
  canClaim,
  canAssign,
  assignees,
  onClaim,
  onUnclaim,
  onAssign,
}: TicketAssignmentProps) {
  const [assigneeId, setAssigneeId] = useState("");
  const [busy, setBusy] = useState(false);
  const selectId = `assign-${ticket.id}`;
  const mine = ticket.assigneeId === myId;
  // The assignee can hand it back; admins and Intern Leaders can take anyone off it
  const canUnclaim = !!ticket.assigneeId && (mine || canAssign);

  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) setAssigneeId("");
  }

  const status = !ticket.assigneeId
    ? "No one is working on this yet."
    : `${mine ? "You are" : `${ticket.assigneeName} is`} working on this — ${
        ticket.assignedByName ? `assigned by ${ticket.assignedByName}` : "claimed"
      }${ticket.assignedAt ? ` on ${formatDate(ticket.assignedAt)}` : ""}.`;

  return (
    <div className="flex flex-col gap-2 rounded-card border border-amber-500/30 bg-amber-50/60 p-3">
      <div className="text-xs font-semibold text-amber-700">Assignment</div>
      <p className="text-caption">{status}</p>

      <div className="flex flex-wrap items-center gap-2">
        {canClaim && !ticket.assigneeId && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => onClaim(ticket.id))}
            className={cn(primaryButtonClass, "px-3.5 py-1.5 text-caption")}>
            {busy ? "Claiming…" : "Claim ticket"}
          </button>
        )}

        {canUnclaim && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => onUnclaim(ticket.id))}
            aria-label={mine ? "Unclaim ticket" : `Unassign ${ticket.assigneeName}`}
            className="rounded-lg border px-3.5 py-1.5 text-caption font-semibold text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-danger disabled:opacity-60">
            {mine ? "Unclaim" : "Unassign"}
          </button>
        )}

        {canAssign && (
          <>
            <label htmlFor={selectId} className="sr-only">
              Assign to
            </label>
            <select
              id={selectId}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className={cn(inputClass, "py-1.5 text-caption")}>
              <option value="">{ticket.assigneeId ? "Reassign to…" : "Assign to…"}</option>
              {assignees
                .filter((a) => a.id !== ticket.assigneeId)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.name !== a.email ? ` (${a.email})` : ""}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={busy || !assigneeId}
              onClick={() => run(() => onAssign(ticket.id, assigneeId))}
              className="rounded-lg border border-amber-600 px-3.5 py-1.5 text-caption font-semibold text-amber-700 transition-colors hover:bg-amber-100 disabled:opacity-60">
              {busy ? "Saving…" : ticket.assigneeId ? "Reassign" : "Assign"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
