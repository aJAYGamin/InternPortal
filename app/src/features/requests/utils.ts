import type { Profile } from "../login/types";
import { certificateSummary, educationSummary, jobSummary, paymentSummary } from "../profile/utils";
import type { HoursLogRequest, ProfileUpdateRequest, RequestStatus, RequestType } from "./types";

/** Each profile field as one line of text, so a change can be shown as old → new */
export const PROFILE_FIELDS: { key: keyof Profile; label: string; format: (p: Profile) => string }[] = [
  { key: "name", label: "Full Name", format: (p) => p.name },
  { key: "preferredName", label: "Preferred Name", format: (p) => p.preferredName },
  { key: "phone", label: "Phone", format: (p) => p.phone },
  { key: "skills", label: "Skills", format: (p) => (p.skills ?? []).join(", ") },
  { key: "languages", label: "Languages", format: (p) => (p.languages ?? []).join(", ") },
  { key: "education", label: "Education", format: (p) => educationSummary(p.education) },
  { key: "certificates", label: "Licenses & Certificates", format: (p) => certificateSummary(p.certificates) },
  { key: "jobs", label: "Job History", format: (p) => jobSummary(p.jobs) },
  // Bank numbers are masked to their last 4 digits
  { key: "payment", label: "Payment", format: (p) => paymentSummary(p.payment) },
];

/** The fields a profile request changes, with their old and new text */
export const changedFields = (req: ProfileUpdateRequest) =>
  PROFILE_FIELDS.map(({ key, label, format }) => ({ key, label, before: format(req.oldProfile), after: format(req.newProfile) })).filter(
    (f) => f.before !== f.after,
  );

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** Label and pill classes per request status */
export const STATUS_META: Record<RequestStatus, { label: string; className: string }> = {
  pending: { label: "PENDING", className: "bg-primary/10 text-primary" },
  approved: { label: "APPROVED", className: "bg-secondary/10 text-secondary" },
  rejected: { label: "REJECTED", className: "bg-red-50 text-danger" },
};

/** Label and pill classes per request type */
export const REQUEST_TYPE_META: Record<RequestType, { label: string; className: string }> = {
  hours: { label: "HOURS LOG", className: "bg-tertiary/10 text-tertiary" },
  profile: { label: "PROFILE", className: "bg-primary-light text-primary" },
  form: { label: "AWARD FORM", className: "bg-amber-500/15 text-amber-700" },
};

/** "hour log", "profile update" or "award form", for button labels */
export const REQUEST_NOUN: Record<RequestType, string> = {
  hours: "hour log",
  profile: "profile update",
  form: "award form",
};

/** Request History column headers; `RequestRow` renders its cells in this order */
export const requestColumns = (isAdmin: boolean) =>
  isAdmin
    ? ["Type", "User", "Submitted", "Status", "Additional Information", "Review"]
    : ["Type", "Submitted", "Status", "Additional Information", "Admin Note"];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "A", "A and B", "A, B and C"; past `max` names the rest become "N others" */
export function listNames(names: string[], max = 4) {
  const shown = names.length > max ? [...names.slice(0, max - 1), `${names.length - (max - 1)} others`] : names;
  if (shown.length <= 1) return shown.join("");

  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

/**
 * Text of the single admin notice that rolls up every pending hour log,
 * e.g. "2 interns are waiting for hour log approval". Null when nothing is pending.
 */
export function hoursDigest(pending: HoursLogRequest[]): { title: string; body: string } | null {
  if (pending.length === 0) return null;

  const byUser = new Map<string, { name: string; logs: number; hours: number }>();
  for (const req of pending) {
    const row = byUser.get(req.userId) ?? { name: req.userName || req.userEmail, logs: 0, hours: 0 };
    row.logs += 1;
    row.hours += req.log.hours;
    byUser.set(req.userId, row);
  }

  const people = [...byUser.values()];
  const who = people.map((p) => `${p.name} (${plural(p.logs, "log")}, ${Math.round(p.hours * 100) / 100}h)`);
  const one = people.length === 1;

  return {
    title: `${plural(people.length, "intern")} ${one ? "is" : "are"} waiting for hour log approval`,
    body: `${listNames(who)} ${one ? "is" : "are"} waiting for you to review ${plural(pending.length, "hour log")}.`,
  };
}
