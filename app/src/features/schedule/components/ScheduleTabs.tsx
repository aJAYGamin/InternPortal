import { cn } from "@lib/cn";
import { SCHEDULE_TABS as TABS } from "../mockData";
import type { ScheduleTab } from "../types";
import { schedulePanelId, scheduleTabId } from "../utils";

/** Schedule page tabs; arrow keys move between them */
export default function ScheduleTabs({ tab, onChange }: { tab: ScheduleTab; onChange: (tab: ScheduleTab) => void }) {
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + 1) % TABS.length].id;
    onChange(next);
    document.getElementById(scheduleTabId(next))?.focus();
  }

  return (
    <div role="tablist" aria-label="Schedule sections" onKeyDown={onKeyDown} className="flex gap-1 border-b">
      {TABS.map((t) => {
        const active = t.id === tab;
        return (
          <button
            key={t.id}
            id={scheduleTabId(t.id)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={schedulePanelId(t.id)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              active ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink",
            )}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
