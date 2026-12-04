import type { IconName } from "@icons/Icon";

/** Result groups, in the order they're listed */
export type SearchGroup = "Pages" | "People" | "Tickets" | "Documents";

/** What choosing a result does */
export type SearchAction =
  | { kind: "go"; to: string }
  | { kind: "open"; url: string }
  | { kind: "message"; userId: string; name: string };

/** One thing the top-bar search can find */
export interface SearchItem {
  id: string;
  group: SearchGroup;
  title: string;
  /** Second line, e.g. "Intern-2027 · View profile" */
  detail: string;
  icon: IconName;
  /** Extra text that matches but isn't shown (email, description) */
  keywords: string;
  action: SearchAction;
}

/** A page offered in search; the layout passes the same list as the sidebar */
export interface SearchPage {
  to: string;
  label: string;
  icon: IconName;
}

export interface SearchResultGroup {
  group: SearchGroup;
  items: SearchItem[];
}
