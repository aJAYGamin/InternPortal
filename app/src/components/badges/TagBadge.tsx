const BADGE_CLASSES: Record<string, string> = {
  Welcome: "bg-primary-light text-primary",
  HR: "bg-secondary/13 text-secondary",
  Events: "bg-tertiary/10 text-tertiary",
  Operations: "bg-tertiary/10 text-tertiary",
  General: "bg-primary-light",
  Approved: "bg-secondary/13 text-secondary",
  Rejected: "bg-red-50 text-danger",
  Ticket: "bg-tertiary/10 text-tertiary",
  Resolved: "bg-secondary/13 text-secondary",
  Claimed: "bg-amber-500/15 text-amber-700",
  Assigned: "bg-primary-light text-primary",
  Unclaimed: "bg-neutral-100 text-muted",
  "Award Form": "bg-amber-500/15 text-amber-700",
  "Hours Approval": "bg-primary text-white",
  Event: "bg-primary-light text-primary",
  Meeting: "bg-tertiary/10 text-tertiary",
  Cancelled: "bg-red-50 text-danger",
};

export default function TagBadge({ label }: { label: string }) {
  return (
    <span
      className={`rounded-sm px-2 py-0.5 text-xs font-medium tracking-wider ${BADGE_CLASSES[label] ?? "bg-gray-100 text-gray-500"}`}>
      {label.toUpperCase()}
    </span>
  );
}
