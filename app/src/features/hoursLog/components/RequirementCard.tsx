import { cn } from "@lib/cn";
import { formatHours } from "../utils";

interface RequirementCardProps {
  /** e.g. "Weekly requirement" */
  label: string;
  /** Approved hours inside the internship: the ones that count */
  approved: number;
  /** Hours still waiting for an admin */
  pending: number;
  requirement: number;
  /** Green for the weekly card, purple for the internship card, so the two are easy to tell apart */
  tone?: RequirementTone;
}

export type RequirementTone = "green" | "purple";

/** Full class strings per tone (Tailwind needs them written out) */
const TONES: Record<RequirementTone, { card: string; text: string; track: string; approved: string; pending: string }> = {
  green: {
    card: "border-secondary/16 bg-secondary/5",
    text: "text-secondary",
    track: "bg-secondary/20",
    approved: "bg-secondary",
    pending: "bg-secondary/40",
  },
  purple: {
    card: "border-purple-600/20 bg-purple-600/5",
    text: "text-purple-700",
    track: "bg-purple-600/20",
    approved: "bg-purple-600",
    pending: "bg-purple-600/40",
  },
};

/**
 * Renders one requirement card (weekly or whole internship):
 * - Approved hours vs. the target (admins set it per intern on Hours Log Configuration)
 * - Hours still waiting for approval
 * - How much is left to log, and a progress bar (solid = approved, light = pending)
 */
export default function RequirementCard({ label, approved, pending, requirement, tone = "green" }: RequirementCardProps) {
  const colors = TONES[tone];
  const remaining = Math.max(requirement - approved - pending, 0);
  const approvedPct = requirement > 0 ? Math.min((approved / requirement) * 100, 100) : 0;
  const pendingPct = requirement > 0 ? Math.min((pending / requirement) * 100, 100 - approvedPct) : 0;

  const status = remaining > 0 ? `${formatHours(remaining)} to go` : approved >= requirement ? "Target met" : "Awaiting approval";

  return (
    <section aria-label={label} className={cn("rounded-card border px-3 py-3", colors.card)}>
      <div className="flex items-center justify-between gap-2.5">
        <div>
          <div className={cn("text-sm font-semibold", colors.text)}>{label}</div>
          <div className="mt-1 text-sm">
            <strong>{formatHours(approved)}</strong> of {formatHours(requirement)} approved
          </div>
          {pending > 0 && <div className="mt-0.5 text-xs text-muted">+{formatHours(pending)} waiting for approval</div>}
        </div>

        <span className={cn("text-xs font-bold", colors.text)}>{status}</span>
      </div>

      <div className={cn("mt-2.5 flex h-1.5 overflow-hidden rounded-full", colors.track)}>
        {/* Widths are the share of the target approved / still pending */}
        <div className={cn("h-full transition-all", colors.approved)} style={{ width: `${approvedPct}%` }} />
        <div className={cn("h-full transition-all", colors.pending)} style={{ width: `${pendingPct}%` }} />
      </div>
    </section>
  );
}
