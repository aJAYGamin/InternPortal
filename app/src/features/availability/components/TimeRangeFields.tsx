import CloseIcon from "@icons/CloseIcon";
import type { TimeRange } from "../types";
import { nextRange, withStart } from "../utils";
import TimeSelect from "./TimeSelect";

interface TimeRangeFieldsProps {
  ranges: TimeRange[];
  onChange: (next: TimeRange[]) => void;
  /** What the times belong to, for screen readers, e.g. "Monday" */
  label: string;
}

/**
 * One row of start / end selects per block of time, a remove button each, and
 * "+ Add hours" for a second or third block (e.g. around classes).
 * The end list only offers times after the start, so a block can't end before it begins.
 */
export default function TimeRangeFields({ ranges, onChange, label }: TimeRangeFieldsProps) {
  const next = nextRange(ranges);
  const update = (index: number, range: TimeRange) => onChange(ranges.map((r, i) => (i === index ? range : r)));
  const suffix = (i: number) => (ranges.length > 1 ? ` (block ${i + 1})` : "");

  return (
    <div className="flex flex-col gap-1.5">
      {ranges.map((range, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1.5">
          <TimeSelect label={`${label} start time${suffix(i)}`} value={range.start} onChange={(start) => update(i, withStart(range, start))} />
          <span aria-hidden="true" className="text-muted">
            –
          </span>
          <TimeSelect label={`${label} end time${suffix(i)}`} value={range.end} after={range.start} onChange={(end) => update(i, { ...range, end })} />
          <button
            type="button"
            onClick={() => onChange(ranges.filter((_, j) => j !== i))}
            aria-label={`Remove ${label} hours${suffix(i)}`}
            title="Remove"
            className="flex size-7 items-center justify-center rounded-md border text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-danger">
            <CloseIcon size={10} />
          </button>
        </div>
      ))}

      {next && (
        <button
          type="button"
          onClick={() => onChange([...ranges, next])}
          className="self-start text-xs font-semibold text-primary hover:underline">
          + Add hours
        </button>
      )}
    </div>
  );
}
