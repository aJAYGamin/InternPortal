export interface Announcement {
  id: number;
  title: string;
  body: string;
  date: string;
  tag: string;
  pinned?: boolean;
  /** Link shown next to Dismiss, e.g. to the page where the notice can be acted on */
  action?: { label: string; to: string };
  /** Who posted it (announcements posted in the portal) */
  postedBy?: string;
  /** Who it was sent to, e.g. "Everyone", "Intern-2027" or "Intern-2027 and 2 others" */
  audience?: string;
}

/** An announcement as saved: who posted it and who may see it */
export interface StoredAnnouncement extends Announcement {
  /** Everyone who may see it besides the poster and admins; null = everyone */
  recipientIds: string[] | null;
  /** null for the built-in announcements */
  createdById: string | null;
}

/** What the post form sends */
export interface NewAnnouncement {
  title: string;
  body: string;
  tag: string;
  recipientIds: string[];
}

/** Someone in the "Send to" list */
export interface AudiencePerson {
  id: string;
  name: string;
}

/** A team (title) in the "Send to" list, with its members; people without a team are grouped last */
export interface AudienceTeam {
  id: string;
  name: string;
  members: AudiencePerson[];
}

/** Announcements the signed-in user can see, and whether they may post */
export interface MyAnnouncements {
  announcements: Announcement[];
  canPost: boolean;
}

/** What `useAnnouncements` returns; passed to the widget as one object */
export interface AnnouncementStore {
  anns: Announcement[];
  openIds: Set<number>;
  /** Admins, and people an admin allowed, may post */
  canPost: boolean;
  /** Re-reads the list and the permission (e.g. after an admin changed it) */
  refresh: () => void;
  /** Resolves to an error message, or null once posted */
  pushAnn: (input: NewAnnouncement) => Promise<string | null>;
  toggleBody: (id: number) => void;
  deleteAnn: (id: number) => void;
}
/**
 * A piece of a post's body: plain text, or a web address / email turned into a link.
 * `href` is always `https://…`, `http://…` or `mailto:…`.
 */
export type TextSegment = { kind: "text"; text: string } | { kind: "link"; text: string; href: string; external: boolean };
