import { useState } from "react";
import Modal from "@components/Modal";
import Avatar from "@icons/Avatar";
import CloseIcon from "@icons/CloseIcon";
import { iconButtonClass } from "@styles/ui";
import type { FriendInvitation } from "../types";
import { inviteDate } from "../utils";

interface FriendInvitesModalProps {
  /** Pending invitations sent to the signed-in user */
  invitations: FriendInvitation[];
  /** Resolves to an error message, or null when answered */
  onRespond: (invitation: FriendInvitation, accept: boolean) => Promise<string | null>;
  onClose: () => void;
}

const BUTTON = "rounded-lg px-3.5 py-1.5 text-xs font-bold disabled:opacity-70";

/** Centered dialog listing friend invitations from other people, with Accept / Decline */
export default function FriendInvitesModal({ invitations, onRespond, onClose }: FriendInvitesModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function respond(invitation: FriendInvitation, accept: boolean) {
    setBusyId(invitation.id);
    const failure = await onRespond(invitation, accept);
    setBusyId(null);
    setError(failure ?? "");
  }

  return (
    <Modal onClose={onClose} widthClass="max-w-md" label="Friend invitations">
      <div className="flex items-start justify-between gap-3 border-b px-6 py-4">
        <div>
          <h2 className="font-bold">Friend invitations</h2>
          <p className="mt-0.5 text-caption text-muted">People who want to connect with you.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={iconButtonClass}>
          <CloseIcon size={12} />
        </button>
      </div>

      {error && <p className="px-6 pt-3 text-caption text-danger">{error}</p>}

      {invitations.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-subtle">No invitations right now</p>
      ) : (
        <ul className="divide-y divide-divider">
          {invitations.map((inv) => {
            const busy = busyId === inv.id;

            return (
              <li key={inv.id} className="flex gap-3 px-6 py-4">
                <Avatar name={inv.from.name} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{inv.from.name}</span>
                    <span className="shrink-0 text-2xs text-subtle">{inviteDate(inv.createdAt)}</span>
                  </div>
                  <div className="truncate text-xs text-subtle">{inv.from.email}</div>
                  {inv.message && <p className="mt-1.5 rounded-card bg-hover px-2.5 py-1.5 text-caption">“{inv.message}”</p>}

                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => respond(inv, true)}
                      aria-label={`Accept invitation from ${inv.from.name}`}
                      className={`${BUTTON} bg-secondary text-white`}>
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => respond(inv, false)}
                      aria-label={`Decline invitation from ${inv.from.name}`}
                      className={`${BUTTON} border hover:bg-hover`}>
                      Decline
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
