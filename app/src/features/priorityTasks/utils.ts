import type { PriorityLink, PriorityTask } from "./types";

/** True for an absolute http(s) URL */
export function isWebUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Portal paths only: "/something", never "//host" (which would leave the site) */
export const isInternalPath = (value: string) => /^\/(?!\/)[\w\-/]*$/.test(value);

/** Tasks for users whose name or email contains `query` */
export function filterByUser(tasks: PriorityTask[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return tasks;
  return tasks.filter((t) => t.userName.toLowerCase().includes(q) || t.userEmail.toLowerCase().includes(q));
}

/** Button text for a task's link */
export function linkLabel(link: PriorityLink, pageLabels: Record<string, string> = {}) {
  if (link.kind === "external") {
    try {
      return `Open ${new URL(link.target).hostname}`;
    } catch {
      return "Open link";
    }
  }
  if (link.target.startsWith("/forms/")) return "Open form";
  return `Go to ${pageLabels[link.target] ?? "page"}`;
}

/** "Nov 30, 2026" */
export const taskDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
