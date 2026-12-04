import { Link } from "react-router";
import type { Announcement } from "../types";
import TagBadge from "@components/badges/TagBadge";
import { cn } from "@lib/cn";
import { dismissButtonClass } from "@styles/ui";
import LinkedText from "./LinkedText";

interface AnnContentProps {
  ann: Announcement;
  toggleAnnBody: (id: number) => void;
  openIds: Set<number>;
  deleteAnn: (id: number) => void;
}

/**
 * Pinned notices stay white with a coloured bar on the left (and their coloured tag):
 * profile decisions green/red, ticket alerts pink, claimed tickets amber, assigned blue,
 * unclaimed grey, resolved green, events blue / pink, and the admins' hour-approval roll-up blue
 */
const NOTICE_BARS: Record<string, string> = {
  Approved: "border-l-secondary",
  Rejected: "border-l-danger",
  Ticket: "border-l-tertiary",
  Resolved: "border-l-secondary",
  Claimed: "border-l-amber-500",
  Assigned: "border-l-primary",
  Unclaimed: "border-l-slate-300",
  "Award Form": "border-l-amber-500",
  "Hours Approval": "border-l-primary",
  Event: "border-l-primary",
  Meeting: "border-l-tertiary",
  Cancelled: "border-l-danger",
};

/* Renders the content of the annoucement
- Title, and who posted it and who it went to (posted announcements)
- Body (only when the user expand the announcement); web and email addresses in it are links
- delete function
*/
export default function AnnContent({ ann, toggleAnnBody, openIds, deleteAnn }: AnnContentProps) {
  // Every row has the bar's width so titles line up; only pinned notices colour it
  const bar = ann.pinned ? (NOTICE_BARS[ann.tag] ?? "border-l-primary") : "border-l-transparent";
  const isOpen = openIds.has(ann.id);

  return (
    <div className={cn("border-b border-l-4 border-b-divider", bar)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => toggleAnnBody(ann.id)}
        onKeyDown={(e) => e.key === "Enter" && toggleAnnBody(ann.id)}
        className="flex items-start gap-2.5 py-3 pr-5 pl-4 text-left transition-colors hover:bg-hover">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <TagBadge label={ann.tag} />
            <span className="text-xs text-muted">{ann.date}</span>
          </div>
          <div className="leading-snug font-semibold">{ann.title}</div>
          {ann.postedBy && (
            <div className="mt-0.5 text-xs text-muted">
              Posted by {ann.postedBy}
              {ann.audience && ` · To ${ann.audience === "Everyone" ? "everyone" : ann.audience}`}
            </div>
          )}
        </div>
        <span
          className={cn(
            "mt-px shrink-0 text-lg leading-none text-muted transition-transform",
            isOpen ? "-rotate-90" : "rotate-90",
          )}>
          ›
        </span>
      </div>

      {isOpen && (
        <div className="pr-5 pb-3.5 pl-4">
          {ann.body && (
            <p className="mb-2.5 text-sm leading-relaxed whitespace-pre-wrap">
              <LinkedText text={ann.body} />
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {ann.action && (
              <Link
                to={ann.action.to}
                className="rounded-md bg-primary px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-primary-dark">
                {ann.action.label}
              </Link>
            )}
            <button onClick={() => deleteAnn(ann.id)} className={dismissButtonClass}>
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
