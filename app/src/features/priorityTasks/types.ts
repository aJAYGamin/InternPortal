/** In progress = shown in red on the user's dashboard; closed / dismissed = history */
export type PriorityStatus = "in_progress" | "closed" | "dismissed";

/** Where a priority task's button leads: a portal page (e.g. a form) or an outside URL (e.g. a Google Form) */
export interface PriorityLink {
  kind: "internal" | "external";
  /** A portal path such as "/forms/form-soc-2026", or a full http(s) URL */
  target: string;
}

/** An urgent to-do an admin gives one user */
export interface PriorityTask {
  id: string;
  title: string;
  description?: string;
  link?: PriorityLink;
  userId: string;
  userName: string;
  userEmail: string;
  status: PriorityStatus;
  createdAt: string;
  createdByName: string;
  updatedAt?: string;
  /** Set when closed or dismissed */
  closedAt?: string;
  closedByName?: string;
}

/** What the admin fills in to create or edit a priority task */
export interface PriorityTaskInput {
  title: string;
  userId: string;
  description?: string;
  link?: PriorityLink;
}

/** A portal page a priority task can link to */
export interface InternalPage {
  path: string;
  label: string;
}
