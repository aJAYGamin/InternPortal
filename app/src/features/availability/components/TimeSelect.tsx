import { cn } from "@lib/cn";
import { inputClass } from "@styles/ui";
import { TIME_OPTIONS, formatTime, toMinutes } from "../utils";

interface TimeSelectProps {
  /** Screen-reader label, e.g. "Monday start time" */
  label: string;
  value: string;
  onChange: (time: string) => void;
  /** For an end time: only times after this one are offered (and "Midnight" at the end of the day) */
  after?: string;
  className?: string;
}

/** Time picker in 30-minute steps. Without `after` it's a start time, so "Midnight" (24:00) isn't offered. */
export default function TimeSelect({ label, value, onChange, after, className }: TimeSelectProps) {
  const options = after ? TIME_OPTIONS.filter((t) => toMinutes(t) > toMinutes(after)) : TIME_OPTIONS.slice(0, -1);

  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "w-30 py-1.5", className)}>
      {options.map((t) => (
        <option key={t} value={t}>
          {formatTime(t)}
        </option>
      ))}
    </select>
  );
}
