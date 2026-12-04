/** Someone in the company directory who can be added as a friend */
export interface Worker {
  /** Matches the person's id in Direct Messages when they already have one */
  id: string;
  name: string;
  /** Shown under the name so two workers with the same name can be told apart */
  email: string;
  title?: string;
}

export type InvitationStatus = "pending" | "accepted" | "declined";

/** A friend request from one worker to another */
export interface FriendInvitation {
  id: string;
  from: Worker;
  to: Worker;
  /** Optional note, e.g. "Hi, I'm Khoa, want to connect with you?" */
  message?: string;
  status: InvitationStatus;
  createdAt: string;
  respondedAt?: string;
}

/** How a worker relates to the signed-in user */
export type Connection = "none" | "friend" | "sent" | "received";
