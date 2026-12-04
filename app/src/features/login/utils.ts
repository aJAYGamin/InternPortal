import type { LoginState, UserRole } from "./types";

type MaybeRole = UserRole | null | undefined;

/** Interns and Intern Leaders: they claim and resolve tickets */
export const isIntern = (role: MaybeRole) => role === "intern" || role === "intern_leader";

/** Roles that log hours and get requirements on Hours Log Configuration */
export const HOURS_ROLES: UserRole[] = ["intern", "intern_leader", "northstar"];

export const logsHours = (role: MaybeRole) => !!role && HOURS_ROLES.includes(role);

/** Admins and Intern Leaders hand tickets to interns */
export const canAssignTickets = (role: MaybeRole) => role === "admin" || role === "intern_leader";

/** No error on the sign-in form */
export const NO_LOGIN_ERROR: LoginState = { field: null, message: "" };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What's wrong with the sign-in fields before trying them, or null when both look fine */
export function loginInputError(email: string, password: string): LoginState | null {
  if (!email.trim()) return { field: "email", message: "Enter your email address" };
  if (!EMAIL_PATTERN.test(email.trim())) return { field: "email", message: "Enter an email address like name@portal.com" };
  if (!password) return { field: "password", message: "Enter your password" };
  return null;
}
