import type { User } from "../../lib/supabase.types";
import type { UserRole } from "../login/types";

/** Users shown per page in the All Users table */
export const USERS_PAGE_SIZE = 5;

/** All Users filters: any of the chosen titles, plus name / department text */
export interface UserFilters {
  titleIds: string[];
  name: string;
  department: string;
}

export const EMPTY_USER_FILTERS: UserFilters = { titleIds: [], name: "", department: "" };

/** Roles offered in the role pickers; Intern Leader is an intern with the "Leader" box ticked */
export const ROLE_CHOICES: UserRole[] = ["intern", "northstar", "admin"];

/** What the role picker shows for a role (Intern Leaders show as Intern + Leader) */
export const roleChoice = (role: UserRole | null): UserRole | "" =>
  role === "intern_leader" ? "intern" : (role ?? "");

/** Role to save from the picker + Leader checkbox */
export const roleFrom = (choice: UserRole, leader: boolean): UserRole =>
  choice === "intern" && leader ? "intern_leader" : choice;

/** Users matching every filter. Name matches the profile name, or the email before the profile exists. */
export function filterUsers(users: User[], { titleIds, name, department }: UserFilters) {
  const nameQ = name.trim().toLowerCase();
  const deptQ = department.trim().toLowerCase();

  return users.filter(
    (u) =>
      (titleIds.length === 0 || (!!u.titleId && titleIds.includes(u.titleId))) &&
      (!nameQ || (u.profile?.name ?? u.email).toLowerCase().includes(nameQ)) &&
      (!deptQ || u.department.toLowerCase().includes(deptQ)),
  );
}

/** One page of `items`; `page` is clamped so a shrinking list never shows an empty page */
export function pageOf<T>(items: T[], page: number, size = USERS_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(page, 0), pages - 1);
  const start = current * size;

  return {
    items: items.slice(start, start + size),
    page: current,
    pages,
    from: items.length ? start + 1 : 0,
    to: Math.min(start + size, items.length),
  };
}
