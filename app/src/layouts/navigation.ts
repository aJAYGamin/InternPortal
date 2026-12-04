import type { IconName } from "@icons/Icon";

/** A page in the sidebar (and in search results) */
export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  /** Which count from the layout to show as a badge */
  badge?: "unreadMessages" | "openTickets";
}

/**
 * Portal pages in sidebar order. Admins don't log hours, and reach Request History
 * from the admin links instead; Tickets stays last.
 */
export function portalPages(isAdmin: boolean): NavItem[] {
  return [
    { to: "/", label: "Dashboard", icon: "dashboard" },
    { to: "/messages", label: "Direct Messages", icon: "messages", badge: "unreadMessages" },
    ...(isAdmin ? [] : [{ to: "/hours", label: "Hours Log", icon: "hours" } as NavItem]),
    { to: "/schedule", label: "Schedule", icon: "schedule" },
    { to: "/organization", label: "Organization/Team", icon: "team" },
    ...(isAdmin ? [] : [{ to: "/history", label: "Request History", icon: "history" } as NavItem]),
    { to: "/tickets", label: "Tickets", icon: "tickets", badge: "openTickets" },
  ];
}

/** Admin-only pages, under the "Admin" heading */
export const ADMIN_PAGES: NavItem[] = [
  { to: "/admin", label: "Users", icon: "admin" },
  { to: "/history", label: "Request History", icon: "history" },
  { to: "/priority-tasks", label: "Priority Tasks", icon: "priority" },
  { to: "/org-config", label: "Org Setup", icon: "orgSetup" },
  { to: "/forms-config", label: "Forms", icon: "forms" },
  { to: "/hours-config", label: "Hours Setup", icon: "hoursSetup" },
];
