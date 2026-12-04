import { useEffect, useRef, useState } from "react";
import Avatar from "@icons/Avatar";
import PriorityDot from "@icons/PriorityDot";
import { cn } from "@lib/cn";
import { inputClass, labelClass, pillClass } from "@styles/ui";
import { formatDate } from "../../requests/utils";
import type { Ticket, TicketAssignee } from "../types";
import TicketAssignment from "./TicketAssignment";

interface TicketRowProps {
  ticket: Ticket;
  /** Signed-in user; only the assignee can resolve */
  myId: string;
  /** Interns and Intern Leaders claim and resolve tickets */
  isIntern: boolean;
  /** Admins and Intern Leaders assign tickets */
  canAssign: boolean;
  assignees: TicketAssignee[];
  onClaim: (id: string) => Promise<boolean>;
  onUnclaim: (id: string) => Promise<boolean>;
  onAssign: (id: string, assigneeId: string) => Promise<boolean>;
  /** Resolves true when the ticket was closed */
  onResolve: (id: string, note: string) => Promise<boolean>;
  /** Opened from search: starts expanded, scrolled into view and highlighted */
  focused?: boolean;
}

const URGENCY_LABEL = { low: "Low", medium: "Medium", high: "High" } as const;

/** Pill per stage: open (no one on it), in progress (claimed / assigned), resolved */
const STAGE = {
  open: { label: "OPEN", className: "bg-primary/10 text-primary" },
  inProgress: { label: "IN PROGRESS", className: "bg-amber-500/15 text-amber-700" },
  resolved: { label: "RESOLVED", className: "bg-secondary/10 text-secondary" },
} as const;

/**
 * One ticket: reporter, title, category, urgency and who is on it. Expands to show
 * details and the assignment (claim / assign); the assignee also gets a required
 * "what's new after the fix" note to resolve it.
 */
export default function TicketRow({
  ticket,
  myId,
  isIntern,
  canAssign,
  assignees,
  onClaim,
  onUnclaim,
  onAssign,
  onResolve,
  focused = false,
}: TicketRowProps) {
  const [open, setOpen] = useState(focused);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focused) rowRef.current?.scrollIntoView({ block: "center" });
  }, [focused]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const isOpen = ticket.status === "open";
  const canResolve = isOpen && isIntern && ticket.assigneeId === myId;
  const stage = STAGE[!isOpen ? "resolved" : ticket.assigneeId ? "inProgress" : "open"];
  const noteId = `fix-note-${ticket.id}`;

  async function resolve() {
    if (!note.trim()) return;
    setBusy(true);
    const ok = await onResolve(ticket.id, note);
    setBusy(false);
    if (ok) setNote("");
  }

  return (
    <div ref={rowRef} className={cn(focused && "bg-primary-light/50")}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-hover">
        <Avatar name={ticket.authorName} size={34} />
        <div className="min-w-0 flex-1">
          <div className={cn("truncate text-sm font-semibold", !isOpen && "text-muted")}>{ticket.title}</div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span>{ticket.authorName}</span>
            <span>·</span>
            <span>{ticket.category}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <PriorityDot priority={ticket.urgency} />
              {URGENCY_LABEL[ticket.urgency]}
            </span>
            <span>·</span>
            <span>{formatDate(ticket.createdAt)}</span>
            {isOpen && ticket.assigneeName && (
              <>
                <span>·</span>
                <span className="font-semibold text-amber-700">
                  {ticket.assigneeId === myId ? "Assigned to you" : `Assigned to ${ticket.assigneeName}`}
                </span>
              </>
            )}
          </div>
        </div>
        <span className={cn(pillClass, "shrink-0 whitespace-nowrap", stage.className)}>{stage.label}</span>
        <span className={cn("text-caption text-muted transition-transform", open && "rotate-90")}>›</span>
      </button>

      {open && (
        <div className="flex flex-col gap-3 px-5 pb-4 sm:pl-17.5">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
          <div className="text-xs text-muted">Reported by {ticket.authorEmail}</div>

          {isOpen && (
            <TicketAssignment
              ticket={ticket}
              myId={myId}
              canClaim={isIntern}
              canAssign={canAssign}
              assignees={assignees}
              onClaim={onClaim}
              onUnclaim={onUnclaim}
              onAssign={onAssign}
            />
          )}

          {canResolve && (
            <div className="flex flex-col gap-2 rounded-card border border-secondary/30 bg-secondary/5 p-3">
              <label htmlFor={noteId} className={cn(labelClass, "mb-0")}>
                What's new after the fix? <span className="text-danger">*</span>
              </label>
              <textarea
                id={noteId}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="e.g. Reset the VPN profile and pushed v2.4 config — reconnect from the tray icon."
                className={cn(inputClass, "w-full resize-y")}
              />
              <button
                type="button"
                disabled={busy || !note.trim()}
                onClick={resolve}
                className="self-start rounded-lg bg-secondary px-4 py-1.5 text-caption font-bold text-white disabled:opacity-60">
                {busy ? "Saving…" : "Mark resolved"}
              </button>
            </div>
          )}

          {isOpen && !canResolve && isIntern && !ticket.assigneeId && (
            <div className="text-caption text-muted">Claim this ticket to mark it resolved.</div>
          )}

          {!isOpen && (
            <div className="flex flex-col gap-1 rounded-card border border-secondary/30 bg-secondary/5 p-3">
              <div className="text-xs font-semibold text-secondary">What's new after the fix</div>
              {ticket.resolutionNote && (
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{ticket.resolutionNote}</p>
              )}
              <div className="text-xs text-muted">
                Resolved by {ticket.resolvedByName ?? "an intern"}
                {ticket.resolvedAt && ` on ${formatDate(ticket.resolvedAt)}`}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
