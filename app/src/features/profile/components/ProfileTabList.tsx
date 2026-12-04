import { cn } from "@lib/cn";
import type { ProfileErrors, ProfileTab } from "../types";
import { ERROR_TAB, PROFILE_TABS, panelId, tabId } from "../utils";

/** Tab buttons above the form; a red dot marks tabs with errors. Left / Right arrows move between tabs. */
export default function ProfileTabList({ tab, onChange, errors }: { tab: ProfileTab; onChange: (t: ProfileTab) => void; errors: ProfileErrors }) {
  const hasError = (t: ProfileTab) => Object.entries(errors).some(([key, msg]) => msg && ERROR_TAB[key as keyof ProfileErrors] === t);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;

    const i = PROFILE_TABS.findIndex((t) => t.id === tab);
    const next = PROFILE_TABS[(i + (e.key === "ArrowRight" ? 1 : -1) + PROFILE_TABS.length) % PROFILE_TABS.length].id;
    onChange(next);
    document.getElementById(tabId(next))?.focus();
  }

  return (
    <div role="tablist" aria-label="Profile sections" onKeyDown={onKeyDown} className="flex gap-1 border-b px-5 sm:px-7">
      {PROFILE_TABS.map((t) => {
        const active = t.id === tab;
        return (
          <button
            key={t.id}
            id={tabId(t.id)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId(t.id)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm transition-colors",
              active ? "border-primary font-bold text-primary" : "border-transparent font-medium hover:text-primary",
            )}>
            {t.label}
            {hasError(t.id) && (
              <>
                <span aria-hidden="true" className="size-1.5 rounded-full bg-danger" />
                <span className="sr-only">(has errors)</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
