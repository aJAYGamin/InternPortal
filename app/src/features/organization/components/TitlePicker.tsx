import { cn } from "@lib/cn";
import { inputClass } from "@styles/ui";
import type { TitleWithCount } from "../../titles/types";

interface TitlePickerProps {
  titles: TitleWithCount[];
  value: string;
  onChange: (titleId: string) => void;
}

/** Admins' dropdown on the Organization/Team page: which title's members to list */
export default function TitlePicker({ titles, value, onChange }: TitlePickerProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="org-title" className="text-sm font-semibold">
        Title
      </label>
      <select id="org-title" value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "w-64")}>
        {titles.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} ({t.memberCount})
          </option>
        ))}
      </select>
    </div>
  );
}
