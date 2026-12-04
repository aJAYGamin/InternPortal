import { cn } from "@lib/cn";
import { inputClass, labelClass } from "@styles/ui";
import type { Duration } from "../types";

/** Input classes, with a red border when the field has an error */
const fieldClass = (hasError?: boolean) => cn(inputClass, "w-full", hasError && "border-red-200");

/** Label text with a red * (required) or a grey "(optional)" */
export function FieldLabel({ htmlFor, label, required, optional }: { htmlFor: string; label: string; required?: boolean; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {label} {required && <span className="text-danger">*</span>}
      {optional && <span className="font-normal tracking-normal text-subtle">(optional)</span>}
    </label>
  );
}

interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  id: string;
  label: string;
  onChange: (value: string) => void;
  required?: boolean;
  optional?: boolean;
  error?: string;
}

/** Labelled text input with its error message underneath */
export function TextField({ id, label, onChange, required, optional, error, className, ...input }: TextFieldProps) {
  return (
    <div className={className}>
      <FieldLabel htmlFor={id} label={label} required={required} optional={optional} />
      <input id={id} {...input} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} className={fieldClass(!!error)} />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

/** From / To month pickers; an empty "To" means the entry is still ongoing */
export function MonthRange({ idPrefix, value, onChange }: { idPrefix: string; value: Duration; onChange: (next: Duration) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <TextField
        id={`${idPrefix}-start`}
        label="From"
        type="month"
        placeholder="YYYY-MM"
        value={value.start}
        onChange={(start) => onChange({ ...value, start })}
      />
      <div>
        <TextField
          id={`${idPrefix}-end`}
          label="To"
          type="month"
          placeholder="YYYY-MM"
          value={value.end}
          onChange={(end) => onChange({ ...value, end })}
        />
        <p className="mt-1 text-2xs text-subtle">Leave empty if this is current</p>
      </div>
    </div>
  );
}
