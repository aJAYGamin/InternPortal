import { useState, type ChangeEvent } from "react";
import { cn } from "@lib/cn";
import { MAX_INTERNSHIP_HOURS, MAX_WEEKLY_HOURS } from "@lib/internConfigApi";
import { inputClass, labelClass, primaryButtonClass } from "@styles/ui";
import type { InternRequirementsPatch } from "../types";
import { EMPTY_REQUIREMENTS_FORM, toRequirementsPatch, type RequirementsFormValues } from "../utils";

interface RequirementsFormProps {
  /** How many interns the changes will apply to */
  selectedCount: number;
  /** Resolves to true when saved; the form then clears */
  onApply: (patch: InternRequirementsPatch) => Promise<boolean>;
  /** Called on every edit, e.g. to hide the last "saved" message */
  onEdit?: () => void;
}

const FIELD = cn(inputClass, "w-full text-caption");

/**
 * Bulk editor on Hours Log Configuration: weekly hours, whole-internship hours and
 * internship start / end dates for everyone selected. Blank fields keep
 * each person's current value.
 */
export default function RequirementsForm({ selectedCount, onApply, onEdit }: RequirementsFormProps) {
  const [values, setValues] = useState<RequirementsFormValues>(EMPTY_REQUIREMENTS_FORM);
  const [saving, setSaving] = useState(false);

  const { patch, error } = toRequirementsPatch(values);
  const hasChanges = Object.keys(patch).length > 0;
  const canApply = selectedCount > 0 && hasChanges && !error && !saving;

  const field = (key: keyof RequirementsFormValues) => ({
    id: `requirements-${key}`,
    value: values[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [key]: e.target.value }));
      onEdit?.();
    },
  });

  async function apply(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canApply) return;

    setSaving(true);
    const ok = await onApply(patch);
    setSaving(false);

    if (ok) setValues(EMPTY_REQUIREMENTS_FORM);
  }

  return (
    <form onSubmit={apply} aria-label="Set intern requirements" className="flex flex-col gap-2 border-b bg-neutral-50 px-5 py-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
        <div>
          <label htmlFor="requirements-weeklyHours" className={labelClass}>
            Weekly hours
          </label>
          <input type="number" min={0} max={MAX_WEEKLY_HOURS} step={0.5} placeholder="e.g. 20" className={FIELD} {...field("weeklyHours")} />
        </div>
        <div>
          <label htmlFor="requirements-internshipHours" className={labelClass}>
            Internship hours
          </label>
          <input
            type="number"
            min={0}
            max={MAX_INTERNSHIP_HOURS}
            step={1}
            placeholder="e.g. 160"
            className={FIELD}
            {...field("internshipHours")}
          />
        </div>
        <div>
          <label htmlFor="requirements-startDate" className={labelClass}>
            Start date
          </label>
          <input type="date" max={values.endDate || undefined} className={FIELD} {...field("startDate")} />
        </div>
        <div>
          <label htmlFor="requirements-endDate" className={labelClass}>
            End date
          </label>
          <input type="date" min={values.startDate || undefined} className={FIELD} {...field("endDate")} />
        </div>
        <button type="submit" disabled={!canApply} className={cn(primaryButtonClass, "col-span-2 lg:col-span-1")}>
          {saving ? "Saving…" : "Apply"}
        </button>
      </div>

      {error ? (
        <p className="text-caption text-danger">{error}</p>
      ) : (
        <p className="text-xs text-muted">
          {selectedCount === 0
            ? "Select people below, then fill in what to change."
            : "Blank fields keep each person's current value. Hours outside the internship dates don't count."}
        </p>
      )}
    </form>
  );
}
