import { useToast } from "@components/toast/toastContext";
import { useState } from "react";
import { cn } from "@lib/cn";
import { inputClass, labelClass, primaryButtonClass, sectionCardClass, toggleChipClass } from "@styles/ui";
import type { FormDraft } from "../../../lib/formsApi";
import type { Title } from "../../titles/types";
import { FIELD_TYPE_LABELS } from "../mockData";
import type { FormField, FormFieldType, FormStatement, FormTemplate } from "../types";
import { blankField, blankStatement, move, templateErrors } from "../utils";

interface FormEditorProps {
  /** Form to edit; omitted for a new one */
  form?: FormTemplate;
  titles: Title[];
  /** Resolves to the saved form, or an error message */
  onSave: (draft: FormDraft) => Promise<FormTemplate | string>;
  onClose: () => void;
}

const FIELD = cn(inputClass, "w-full text-caption");
const SMALL = "rounded-md border px-2 py-1 text-xs font-semibold transition-colors hover:bg-hover disabled:opacity-40";

const EMPTY_DRAFT: FormDraft = {
  name: "",
  awardName: "",
  amount: "",
  message: "Congratulations {{name}}! We are honored to award you with the {{award}}.",
  fields: [{ id: "f-name", label: "Full Name", type: "text", required: true, prefill: "name" }],
  statements: [{ id: "s-accept", text: "You accept the {{award}} in the amount of {{amount}}.", required: true }],
  signatureNote: "Your signature below confirms everything above is true, correct, and your own.",
  titleIds: [],
};

/** Up / down / remove buttons for a field or statement row */
function RowControls({ index, count, label, onMove, onRemove }: { index: number; count: number; label: string; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`} className={SMALL}>
        Up
      </button>
      <button type="button" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`} className={SMALL}>
        Down
      </button>
      <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className={cn(SMALL, "text-danger hover:bg-red-50")}>
        ✕
      </button>
    </div>
  );
}

/**
 * Admin editor for an award form template:
 * - Header: award name, amount, message ({{name}}, {{award}}, {{amount}} are filled in per person)
 * - Fields (type + required), statements to tick (required / optional), signature paragraph
 * - Titles that get the form
 * Saving bumps the version; earlier submissions keep the wording they signed.
 */
export default function FormEditor({ form, titles, onSave, onClose }: FormEditorProps) {
  const [draft, setDraft] = useState<FormDraft>(() => (form ? { ...form } : EMPTY_DRAFT));
  const [error, setError] = useState("");
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<FormDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
  };
  const setField = (i: number, patch: Partial<FormField>) => set({ fields: draft.fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const setStatement = (i: number, patch: Partial<FormStatement>) =>
    set({ statements: draft.statements.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  function toggleTitle(id: string) {
    set({ titleIds: draft.titleIds.includes(id) ? draft.titleIds.filter((t) => t !== id) : [...draft.titleIds, id] });
  }

  async function save(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const problems = templateErrors(draft);
    if (problems.length) return setError(problems[0]);

    setSaving(true);
    const result = await onSave(draft);
    setSaving(false);

    if (typeof result === "string") return setError(result);
    setError("");
    setDraft({ ...result });
    toast(`Form saved as version ${result.version}`);
  }

  return (
    <form onSubmit={save} className={sectionCardClass} aria-label={form ? `Edit ${form.name}` : "New award form"}>
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h2 className="font-bold">{form ? `Edit: ${form.name}` : "New award form"}</h2>
          <p className="mt-0.5 text-caption text-muted">
            Use {"{{name}}"}, {"{{award}}"} and {"{{amount}}"} in the message and statements.
          </p>
        </div>
        <button type="button" onClick={onClose} className="text-caption font-semibold text-muted hover:text-primary">
          Close
        </button>
      </div>

      <div className="flex flex-col gap-5 px-6 py-5">
        {/* Header */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="form-name" className={labelClass}>
              Form name <span className="text-danger">*</span>
            </label>
            <input id="form-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="2026 Scholarship – Award Acceptance" className={FIELD} />
          </div>
          <div>
            <label htmlFor="form-award" className={labelClass}>
              Award name <span className="text-danger">*</span>
            </label>
            <input id="form-award" value={draft.awardName} onChange={(e) => set({ awardName: e.target.value })} placeholder="2026 Still Our Children Scholarship" className={FIELD} />
          </div>
          <div>
            <label htmlFor="form-amount" className={labelClass}>
              Amount
            </label>
            <input id="form-amount" value={draft.amount} onChange={(e) => set({ amount: e.target.value })} placeholder="$250 USD" className={FIELD} />
          </div>
        </div>
        <div>
          <label htmlFor="form-message" className={labelClass}>
            Congratulations message
          </label>
          <textarea id="form-message" rows={4} value={draft.message} onChange={(e) => set({ message: e.target.value })} className={cn(FIELD, "resize-y")} />
        </div>

        {/* Titles */}
        <div role="group" aria-label="Titles that get this form">
          <div className={labelClass}>Given to titles</div>
          <div className="flex flex-wrap gap-1.5">
            {titles.map((t) => (
              <button key={t.id} type="button" aria-pressed={draft.titleIds.includes(t.id)} onClick={() => toggleTitle(t.id)} className={toggleChipClass(draft.titleIds.includes(t.id))}>
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Fields */}
        <div>
          <div className={labelClass}>Fields</div>
          <ul className="flex flex-col gap-2">
            {draft.fields.map((f, i) => (
              <li key={f.id} className="flex flex-wrap items-center gap-2 rounded-card border p-2">
                <input aria-label={`Field ${i + 1} label`} value={f.label} onChange={(e) => setField(i, { label: e.target.value })} placeholder="Label, e.g. Mailing Address" className={cn(inputClass, "min-w-40 flex-1 py-1.5 text-caption")} />
                <select aria-label={`Field ${i + 1} type`} value={f.type} onChange={(e) => setField(i, { type: e.target.value as FormFieldType })} className={cn(inputClass, "py-1.5 text-caption")}>
                  {Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <select aria-label={`Field ${i + 1} pre-fill`} value={f.prefill ?? ""} onChange={(e) => setField(i, { prefill: (e.target.value || undefined) as FormField["prefill"] })} className={cn(inputClass, "py-1.5 text-caption")}>
                  <option value="">No pre-fill</option>
                  <option value="name">Pre-fill name</option>
                  <option value="email">Pre-fill email</option>
                </select>
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  <input type="checkbox" checked={f.required} onChange={(e) => setField(i, { required: e.target.checked })} className="size-3.5 accent-primary" />
                  Required
                </label>
                <RowControls index={i} count={draft.fields.length} label={`field ${i + 1}`} onMove={(d) => set({ fields: move(draft.fields, i, d) })} onRemove={() => set({ fields: draft.fields.filter((_, j) => j !== i) })} />
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => set({ fields: [...draft.fields, blankField()] })} className={cn(SMALL, "mt-2 text-primary")}>
            + Add field
          </button>
        </div>

        {/* Statements */}
        <div>
          <div className={labelClass}>Statements to agree to</div>
          <ul className="flex flex-col gap-2">
            {draft.statements.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-start gap-2 rounded-card border p-2">
                <textarea aria-label={`Statement ${i + 1}`} rows={2} value={s.text} onChange={(e) => setStatement(i, { text: e.target.value })} placeholder="You understand that…" className={cn(inputClass, "min-w-56 flex-1 resize-y py-1.5 text-caption")} />
                <label className="flex items-center gap-1.5 pt-1.5 text-xs font-semibold">
                  <input type="checkbox" checked={s.required} onChange={(e) => setStatement(i, { required: e.target.checked })} className="size-3.5 accent-primary" />
                  Required
                </label>
                <RowControls index={i} count={draft.statements.length} label={`statement ${i + 1}`} onMove={(d) => set({ statements: move(draft.statements, i, d) })} onRemove={() => set({ statements: draft.statements.filter((_, j) => j !== i) })} />
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => set({ statements: [...draft.statements, blankStatement()] })} className={cn(SMALL, "mt-2 text-primary")}>
            + Add statement
          </button>
        </div>

        <div>
          <label htmlFor="form-signature-note" className={labelClass}>
            Signature paragraph
          </label>
          <textarea id="form-signature-note" rows={3} value={draft.signatureNote} onChange={(e) => set({ signatureNote: e.target.value })} className={cn(FIELD, "resize-y")} />
          <p className="mt-1 text-2xs text-subtle">The awardee types their full name (Firstname Lastname); the date is added automatically.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className={cn(primaryButtonClass, "text-caption")}>
            {saving ? "Saving…" : "Save form"}
          </button>
          {form && <span className="text-xs text-muted">Currently version {form.version}</span>}
          {error && <span className="text-caption text-danger">{error}</span>}
        </div>
      </div>
    </form>
  );
}
