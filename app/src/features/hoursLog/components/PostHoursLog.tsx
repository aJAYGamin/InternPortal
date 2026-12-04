import { cn } from "@lib/cn";
import { inputClass, primaryButtonClass } from "@styles/ui";
import { usePostHoursLog } from "../hooks";
import { PROJECTS } from "../mockData";

interface PostHoursLogProps {
  /** Resolves to an error message, or null when the log was submitted */
  logHours: (description: string, hours: string, project: string) => Promise<string | null>;
  /** Why the selected day can't be logged (outside the internship); disables the form */
  disabledReason?: string | null;
}

/**
 * Renders a form for new log, include
 * - A text area description
 * - A number hour input
 * - A projects' selection
 * New logs are sent to admins for approval before they count.
 */
export default function PostHoursLog({ logHours, disabledReason }: PostHoursLogProps) {
  const { description, setDescription, hours, setHours, project, setProject, submitting, setSubmitting, error, setError, reset } =
    usePostHoursLog();
  const disabled = !!disabledReason || submitting;

  /** Submits the log; on success reset the input, otherwise show why it failed */
  const post = async () => {
    if (disabled) return;

    setSubmitting(true);
    const failure = await logHours(description, hours, project);
    setSubmitting(false);

    if (failure) setError(failure);
    else reset();
  };

  return (
    <div className="flex flex-col gap-2 border-t border-divider bg-neutral-50 px-5 pt-3 pb-4.5">
      {disabledReason && (
        <p role="note" className="rounded-card border-l-3 border-primary bg-primary-light px-3 py-2 text-caption leading-snug">
          {disabledReason}
        </p>
      )}

      <div className="flex gap-2">
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && post()}
          placeholder="What did you work on?"
          aria-label="What did you work on?"
          disabled={!!disabledReason}
          className={cn(inputClass, "min-w-0 flex-1")}
        />
        <input
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && post()}
          placeholder="hrs"
          aria-label="Hours"
          type="number"
          min="0.25"
          max="12"
          step="0.25"
          disabled={!!disabledReason}
          className={cn(inputClass, "w-15 px-2.5 text-center")}
        />
      </div>
      <div className="flex gap-2">
        <select
          value={project}
          onChange={(e) => setProject(e.target.value)}
          aria-label="Project"
          disabled={!!disabledReason}
          className={cn(inputClass, "flex-1")}>
          {PROJECTS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button onClick={post} disabled={disabled} className={cn(primaryButtonClass, "px-4.5")}>
          {submitting ? "Sending…" : "Log"}
        </button>
      </div>

      {error && <p className="text-caption text-danger">{error}</p>}
      {!disabledReason && (
        <p className="text-xs text-muted">New logs need admin approval before they count toward your requirements.</p>
      )}
    </div>
  );
}
