import EmptyState from "@components/EmptyState";
import { useToast } from "@components/toast/toastContext";
import { useState } from "react";
import { cn } from "@lib/cn";
import { inputClass, primaryButtonClass, sectionCardClass } from "@styles/ui";
import { MAX_TITLE_LENGTH } from "../../titles/mockData";
import type { TitleWithCount } from "../../titles/types";

interface TitlesCardProps {
  titles: TitleWithCount[];
  /** Resolve to an error message, or null when saved */
  onCreate: (name: string) => Promise<string | null>;
  onRename: (id: string, name: string) => Promise<string | null>;
}

const SMALL_BUTTON = "rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-hover disabled:opacity-60";

/**
 * Titles card: the title is the key that groups users (team page + group chat).
 * Admins add titles (each new one gets its group chat automatically) and rename them.
 */
export default function TitlesCard({ titles, onCreate, onRename }: TitlesCardProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  async function run(action: () => Promise<string | null>, success: string) {
    setBusy(true);
    const failure = await action();
    setBusy(false);
    setError(failure ?? "");
    if (!failure) toast(success);
    return !failure;
  }

  async function create(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = newName.trim();
    if (await run(() => onCreate(name), `Added “${name}” and created its group chat`)) setNewName("");
  }

  async function rename(id: string) {
    const name = draft.trim();
    if (await run(() => onRename(id, name), `Renamed to “${name}”`)) setEditingId(null);
  }

  return (
    <div className={sectionCardClass}>
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h2 className="font-bold">Titles</h2>
          <p className="mt-0.5 text-caption text-muted">
            A title (e.g. Intern-2027) groups users. Each title has its own group chat, created with the title.
          </p>
        </div>
        <span className="text-caption text-muted">{titles.length} total</span>
      </div>

      <form onSubmit={create} className="flex gap-2 border-b px-6 py-3.5">
        <label htmlFor="new-title-name" className="sr-only">
          New title
        </label>
        <input
          id="new-title-name"
          value={newName}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => {
            setNewName(e.target.value);
            setError("");
          }}
          placeholder="New title, e.g. Intern-2028"
          className={cn(inputClass, "min-w-0 flex-1 text-caption")}
        />
        <button type="submit" disabled={busy || !newName.trim()} className={cn(primaryButtonClass, "text-caption")}>
          + Add title
        </button>
      </form>

      {error && <p className="px-6 pt-2.5 text-caption text-danger">{error}</p>}

      {titles.length === 0 ? (
        <EmptyState compact icon="orgSetup" message="No titles yet" />
      ) : (
        <ul className="divide-y divide-divider">
          {titles.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 px-6 py-2.5">
              {editingId === t.id ? (
                <>
                  <label htmlFor={`rename-${t.id}`} className="sr-only">
                    Rename {t.name}
                  </label>
                  <input
                    id={`rename-${t.id}`}
                    autoFocus
                    value={draft}
                    maxLength={MAX_TITLE_LENGTH}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") rename(t.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className={cn(inputClass, "min-w-0 flex-1 py-1.5 text-caption")}
                  />
                  <button type="button" disabled={busy || !draft.trim()} onClick={() => rename(t.id)} className={SMALL_BUTTON}>
                    Save
                  </button>
                  <button type="button" disabled={busy} onClick={() => setEditingId(null)} className={SMALL_BUTTON}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 text-sm font-semibold">{t.name}</span>
                  <span className="text-xs text-muted">
                    {t.memberCount} {t.memberCount === 1 ? "member" : "members"}
                  </span>
                  <span className="rounded-md bg-primary-light px-2 py-0.5 text-2xs font-bold tracking-wider text-primary">
                    GROUP CHAT
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setDraft(t.name);
                      setError("");
                    }}
                    aria-label={`Rename ${t.name}`}
                    className={SMALL_BUTTON}>
                    Rename
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
