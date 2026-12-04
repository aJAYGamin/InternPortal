import { useState } from "react";
import { useSearchParams } from "react-router";
import EmptyState from "@components/EmptyState";
import SkeletonRows from "@components/Skeleton";
import { useConfirmed } from "@components/toast/toastContext";
import { cn } from "@lib/cn";
import PageHeader from "@components/PageHeader";
import { narrowPageClass, sectionCardClass, toggleChipClass } from "@styles/ui";
import NewTicketForm from "../features/tickets/components/NewTicketForm";
import TicketRow from "../features/tickets/components/TicketRow";
import type { TicketStatus } from "../features/tickets/types";
import { useAuth } from "../features/login/useAuth";
import { canAssignTickets, isIntern as isInternRole } from "../features/login/utils";
import { usePortal } from "../layouts/usePortal";

type Filter = TicketStatus | "mine" | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "mine", label: "Assigned to me" },
  { id: "resolved", label: "Resolved" },
  { id: "all", label: "All" },
];

/**
 * Tickets page: report a technical issue and every member of the digital team
 * gets a notice on their dashboard. The board below is shared:
 * - Interns (and Intern Leaders) claim an open ticket, or an admin / Intern Leader assigns it;
 *   the assignee can unclaim it, and admins / Intern Leaders can unassign it
 * - Only the assignee can mark it resolved, and must say what's new after the fix
 * - The intern team is notified when a ticket is claimed, assigned and completed
 * - `?ticket=<id>` (from the top-bar search) shows every ticket and opens that one
 */
export default function TicketsPage() {
  const { user } = useAuth();
  const { tickets: store } = usePortal();
  const myId = user?.id ?? "";
  const isIntern = isInternRole(user?.role);
  const canAssign = canAssignTickets(user?.role);
  const { tickets, assignees, loading, error, openCount, submit, claim, unclaim, assign, resolve } = store;
  const confirmed = useConfirmed();
  const [params] = useSearchParams();
  const focusId = params.get("ticket");
  const [filter, setFilter] = useState<Filter>(focusId ? "all" : "open");
  // A new ticket picked in search while already on this page: show everything so it's in the list
  const [shownFocus, setShownFocus] = useState(focusId);
  if (focusId !== shownFocus) {
    setShownFocus(focusId);
    if (focusId) setFilter("all");
  }

  const mine = tickets.filter((t) => t.status === "open" && t.assigneeId === myId);
  const visible =
    filter === "all" ? tickets : filter === "mine" ? mine : tickets.filter((t) => t.status === filter);
  const counts: Record<Filter, number> = {
    open: openCount,
    mine: mine.length,
    resolved: tickets.length - openCount,
    all: tickets.length,
  };
  // Only interns have tickets of their own
  const filters = isIntern ? FILTERS : FILTERS.filter((f) => f.id !== "mine");

  return (
    <div className={narrowPageClass}>
      <PageHeader
        title="Tech Support Tickets"
        description="Having a technical issue? Send it here and the whole digital team is notified. Interns claim tickets, or an admin or Intern Leader assigns them."
      />

      <NewTicketForm onSubmit={confirmed(submit, "Ticket sent — the whole team has been notified")} />

      {error && <p className="text-caption text-danger">{error}</p>}

      <div className={sectionCardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="font-bold">Team tickets</h2>
          <div className="flex gap-1.5">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(toggleChipClass(active), "flex items-center gap-1 px-3 font-medium")}>
                  {f.label}
                  {counts[f.id] > 0 && (
                    <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-primary text-white" : "bg-line")}>
                      {counts[f.id]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <SkeletonRows rows={4} avatar label="Loading tickets" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="tickets"
            message={filter === "open" ? "No open tickets" : filter === "mine" ? "Nothing assigned to you right now" : "No tickets yet"}
            hint={filter === "open" ? "Everything's working." : undefined}
          />
        ) : (
          // Keyed on the searched ticket so its row opens even if the list was already showing
          <div key={focusId ?? ""} className="divide-y divide-divider">
            {visible.map((t) => (
              <TicketRow
                key={t.id}
                focused={t.id === focusId}
                ticket={t}
                myId={myId}
                isIntern={isIntern}
                canAssign={canAssign}
                assignees={assignees}
                onClaim={confirmed(claim, "Ticket claimed")}
                onUnclaim={confirmed(unclaim, "Ticket unclaimed")}
                onAssign={confirmed(assign, "Ticket assigned")}
                onResolve={confirmed(resolve, "Ticket resolved — the team has been told")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
