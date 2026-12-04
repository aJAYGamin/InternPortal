import { useState } from "react";
import Modal from "@components/Modal";
import Avatar from "@icons/Avatar";
import CloseIcon from "@icons/CloseIcon";
import { cn } from "@lib/cn";
import { iconButtonClass, inputClass, labelClass, primaryButtonClass } from "@styles/ui";
import { MAX_INVITE_MESSAGE } from "../mockData";
import type { Connection, Worker } from "../types";
import { CONNECTION_LABELS, searchWorkers } from "../utils";

interface AddFriendModalProps {
  workers: Worker[];
  connection: (workerId: string) => Connection;
  /** Resolves to an error message, or null once sent */
  onSend: (toId: string, message?: string) => Promise<string | null>;
  onClose: () => void;
  /** Used in the message placeholder, e.g. "Hi, I'm Khoa, …" */
  myFirstName: string;
}

/**
 * Centered "Add a friend" dialog:
 * - Search workers by name; each result shows the email in small grey text so
 *   two people with the same name can be told apart
 * - Picking a worker is required; the message is optional
 */
export default function AddFriendModal({ workers, connection, onSend, onClose, myFirstName }: AddFriendModalProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Worker | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<Worker | null>(null);

  const results = searchWorkers(workers, query);

  async function send(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return setError("Choose who you want to add.");

    setSending(true);
    const failure = await onSend(selected.id, message);
    setSending(false);

    if (failure) return setError(failure);
    setSentTo(selected);
  }

  function addAnother() {
    setSentTo(null);
    setSelected(null);
    setQuery("");
    setMessage("");
    setError("");
  }

  return (
    <Modal onClose={onClose} widthClass="max-w-md" label="Add a friend">
      <div className="flex items-start justify-between gap-3 border-b px-6 py-4">
        <div>
          <h2 className="font-bold">Add a friend</h2>
          <p className="mt-0.5 text-caption text-muted">Search for a worker by name and send them an invitation.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={iconButtonClass}>
          <CloseIcon size={12} />
        </button>
      </div>

      {sentTo ? (
        <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
          <p role="status" className="text-sm">
            <span className="font-semibold text-secondary">Invitation sent</span> to <strong>{sentTo.name}</strong>
            <span className="block text-xs text-subtle">{sentTo.email}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={addAnother} className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-hover">
              Add another
            </button>
            <button type="button" onClick={onClose} className={primaryButtonClass}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-4 px-6 py-5">
          <div>
            <label htmlFor="friend-search" className={labelClass}>
              Worker <span className="text-danger">*</span>
            </label>

            {selected ? (
              <div className="flex items-center gap-2.5 rounded-card border border-primary bg-primary-light px-3 py-2">
                <Avatar name={selected.name} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{selected.name}</div>
                  <div className="truncate text-xs text-subtle">{selected.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs font-semibold text-muted hover:text-primary">
                  Change
                </button>
              </div>
            ) : (
              <>
                <input
                  id="friend-search"
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setError("");
                  }}
                  placeholder="Search by name…"
                  className={cn(inputClass, "w-full")}
                />

                {query.trim() && (
                  <ul aria-label="Search results" className="mt-2 max-h-56 overflow-y-auto rounded-card border divide-y divide-divider">
                    {results.length === 0 ? (
                      <li className="px-3 py-4 text-center text-caption text-subtle">No workers named "{query.trim()}"</li>
                    ) : (
                      results.map((w) => {
                        const status = connection(w.id);

                        return (
                          <li key={w.id}>
                            <button
                              type="button"
                              disabled={status !== "none"}
                              onClick={() => {
                                setSelected(w);
                                setError("");
                              }}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:hover:bg-transparent">
                              <Avatar name={w.name} size={30} />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold">{w.name}</div>
                                <div className="truncate text-xs text-subtle">{w.email}</div>
                              </div>
                              {status !== "none" && (
                                <span className="text-2xs font-bold tracking-wider whitespace-nowrap text-muted">
                                  {CONNECTION_LABELS[status].toUpperCase()}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                )}
              </>
            )}
          </div>

          <div>
            <label htmlFor="friend-message" className={labelClass}>
              Message <span className="font-normal tracking-normal text-subtle">(optional)</span>
            </label>
            <textarea
              id="friend-message"
              rows={3}
              maxLength={MAX_INVITE_MESSAGE}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Hi, I'm ${myFirstName}, want to connect with you?`}
              className={cn(inputClass, "w-full resize-none")}
            />
            <div className="mt-0.5 text-right text-2xs text-subtle">
              {message.length}/{MAX_INVITE_MESSAGE}
            </div>
          </div>

          {error && <p className="text-caption text-danger">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-hover">
              Cancel
            </button>
            <button type="submit" disabled={sending} className={primaryButtonClass}>
              {sending ? "Sending…" : "Send invitation"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
