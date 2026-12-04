import Icon, { type IconName } from "@icons/Icon";
import { cn } from "@lib/cn";

interface EmptyStateProps {
  /** One short line, e.g. "No open tickets" */
  message: React.ReactNode;
  /** Optional second line with more detail */
  hint?: React.ReactNode;
  icon?: IconName;
  /** Optional button or link under the text */
  action?: React.ReactNode;
  /** Less padding, for small cards and table cells */
  compact?: boolean;
  className?: string;
}

/** The one "nothing here" look: a soft icon, a line of text, and an optional action */
export default function EmptyState({ message, hint, icon = "inbox", action, compact = false, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-5 text-center", compact ? "gap-1.5 py-5" : "gap-2 py-10", className)}>
      <span className={cn("flex items-center justify-center rounded-full bg-primary-light text-primary", compact ? "size-9" : "size-11")}>
        <Icon name={icon} size={compact ? 18 : 22} />
      </span>
      <p className="text-sm font-semibold">{message}</p>
      {hint && <p className="max-w-90 text-caption text-muted">{hint}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
