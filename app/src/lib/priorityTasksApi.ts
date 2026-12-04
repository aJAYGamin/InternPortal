import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import { SEED_FORMS } from "../features/forms/mockData";
import type { FormTemplate } from "../features/forms/types";
import {
  INTERNAL_PAGES,
  MAX_PRIORITY_DESCRIPTION,
  MAX_PRIORITY_TITLE,
  SEED_PRIORITY_TASKS,
} from "../features/priorityTasks/mockData";
import type { PriorityLink, PriorityTask, PriorityTaskInput } from "../features/priorityTasks/types";
import { isInternalPath, isWebUrl } from "../features/priorityTasks/utils";
import { FORMS_KEY, PRIORITY_TASKS_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";
import { titleName } from "./titlesApi";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const readTasks = () => readList<PriorityTask>(PRIORITY_TASKS_KEY, SEED_PRIORITY_TASKS);
const writeTasks = (tasks: PriorityTask[]) => writeList(PRIORITY_TASKS_KEY, tasks);
const newestFirst = (a: PriorityTask, b: PriorityTask) => b.createdAt.localeCompare(a.createdAt);
const displayName = (u: MockUser) => u.profile?.name || u.email;

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

/** Admin, or the reason they can't continue */
function requireAdmin(): MockUser | AuthError {
  const me = signedIn();
  if (!me) return fail("Not signed in", 401);
  if (me.role !== "admin") return fail("Only admins can manage priority tasks", 403);
  return me;
}

/** Activated accounts that aren't admins: priority tasks go to them */
const assignableUsers = () => readUsers().filter((u) => u.role !== null && u.role !== "admin");

/** A link is a known portal page (or award form), or an http(s) URL */
function linkError(link: PriorityLink): string | null {
  if (link.kind === "external") return isWebUrl(link.target) ? null : "Enter a full web address starting with https://";

  const forms = readList<FormTemplate>(FORMS_KEY, SEED_FORMS);
  const known =
    INTERNAL_PAGES.some((p) => p.path === link.target) || forms.some((f) => `/forms/${f.id}` === link.target);
  return isInternalPath(link.target) && known ? null : "Choose a page in the portal";
}

/** Cleaned-up input with the assignee, or why it can't be saved */
function checkInput(input: PriorityTaskInput): { error: AuthError } | { title: string; description?: string; link?: PriorityLink; user: MockUser } {
  const title = input.title.trim();
  if (!title) return { error: fail("Enter a priority title", 400) };
  if (title.length > MAX_PRIORITY_TITLE) return { error: fail(`Keep the title under ${MAX_PRIORITY_TITLE} characters`, 400) };

  const user = assignableUsers().find((u) => u.id === input.userId);
  if (!user) return { error: fail("Choose who the task is for", 400) };

  const description = input.description?.trim() || undefined;
  if (description && description.length > MAX_PRIORITY_DESCRIPTION) {
    return { error: fail(`Keep the description under ${MAX_PRIORITY_DESCRIPTION} characters`, 400) };
  }

  const link = input.link?.target.trim() ? { kind: input.link.kind, target: input.link.target.trim() } : undefined;
  const badLink = link && linkError(link);
  if (badLink) return { error: fail(badLink, 400) };

  return { title, description, link, user };
}

/** The signed-in user's in-progress priority tasks, newest first (shown in red on the dashboard) */
async function listMyTasks(): Promise<Result<PriorityTask[]>> {
  await delay(150);
  const me = signedIn();
  if (!me) return { data: [], error: fail("Not signed in", 401) };

  return { data: readTasks().filter((t) => t.userId === me.id && t.status === "in_progress").sort(newestFirst), error: null };
}

/** Admin only: every priority task, in progress and history, newest first */
async function listAllTasks(): Promise<Result<PriorityTask[]>> {
  await delay(200);
  const admin = requireAdmin();
  if ("status" in admin) return { data: [], error: admin };

  return { data: [...readTasks()].sort(newestFirst), error: null };
}

/** Admin only: who a priority task can be given to, sorted by name */
async function listAssignableUsers(): Promise<Result<{ id: string; name: string; email: string; title: string }[]>> {
  await delay(150);
  const admin = requireAdmin();
  if ("status" in admin) return { data: [], error: admin };

  const users = assignableUsers()
    .map((u) => ({ id: u.id, name: displayName(u), email: u.email, title: titleName(u.titleId) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { data: users, error: null };
}

/** Admin only: gives one user a priority task (title and user required; description and link optional) */
async function createTask(input: PriorityTaskInput): Promise<Result<PriorityTask | null>> {
  await delay(300);
  const admin = requireAdmin();
  if ("status" in admin) return { data: null, error: admin };

  const checked = checkInput(input);
  if ("error" in checked) return { data: null, error: checked.error };

  const task: PriorityTask = {
    id: crypto.randomUUID(),
    title: checked.title,
    ...(checked.description && { description: checked.description }),
    ...(checked.link && { link: checked.link }),
    userId: checked.user.id,
    userName: displayName(checked.user),
    userEmail: checked.user.email,
    status: "in_progress",
    createdAt: new Date().toISOString(),
    createdByName: displayName(admin),
  };
  writeTasks([...readTasks(), task]);
  return { data: task, error: null };
}

/** Admin only: edits an in-progress task */
async function updateTask(id: string, input: PriorityTaskInput): Promise<Result<PriorityTask | null>> {
  await delay(300);
  const admin = requireAdmin();
  if ("status" in admin) return { data: null, error: admin };

  const tasks = readTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task || task.status !== "in_progress") return { data: null, error: fail("Only in-progress tasks can be edited", 404) };

  const checked = checkInput(input);
  if ("error" in checked) return { data: null, error: checked.error };

  const updated: PriorityTask = {
    ...task,
    title: checked.title,
    description: checked.description,
    link: checked.link,
    userId: checked.user.id,
    userName: displayName(checked.user),
    userEmail: checked.user.email,
    updatedAt: new Date().toISOString(),
  };
  writeTasks(tasks.map((t) => (t.id === id ? updated : t)));
  return { data: updated, error: null };
}

/** Admin only: closes (done) or dismisses (no longer needed) a task; both move it to history */
async function finishTask(id: string, status: "closed" | "dismissed"): Promise<Result<PriorityTask | null>> {
  await delay(250);
  const admin = requireAdmin();
  if ("status" in admin) return { data: null, error: admin };

  const tasks = readTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task || task.status !== "in_progress") return { data: null, error: fail("Task not found or already in history", 404) };

  const finished: PriorityTask = { ...task, status, closedAt: new Date().toISOString(), closedByName: displayName(admin) };
  writeTasks(tasks.map((t) => (t.id === id ? finished : t)));
  return { data: finished, error: null };
}

/** Admin only: permanently deletes a task from history (in-progress tasks must be closed or dismissed first) */
async function deleteTask(id: string): Promise<Result<null>> {
  await delay(250);
  const admin = requireAdmin();
  if ("status" in admin) return { data: null, error: admin };

  const tasks = readTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task) return { data: null, error: fail("Task not found", 404) };
  if (task.status === "in_progress") return { data: null, error: fail("Close or dismiss the task before deleting it", 409) };

  writeTasks(tasks.filter((t) => t.id !== id));
  return { data: null, error: null };
}

/**
 * Closes a user's in-progress tasks that link to `path`, e.g. once they submit the
 * award form the task pointed to. Used by `formsApi`; returns how many were closed.
 */
export function closeLinkedTasks(userId: string, path: string, byName: string) {
  const tasks = readTasks();
  const now = new Date().toISOString();
  let closed = 0;

  const next = tasks.map((t) => {
    if (t.userId !== userId || t.status !== "in_progress" || t.link?.kind !== "internal" || t.link.target !== path) return t;
    closed++;
    return { ...t, status: "closed" as const, closedAt: now, closedByName: byName };
  });
  if (closed) writeTasks(next);
  return closed;
}

export const priorityTasksApi = {
  listMyTasks,
  listAllTasks,
  listAssignableUsers,
  createTask,
  updateTask,
  closeTask: (id: string) => finishTask(id, "closed"),
  dismissTask: (id: string) => finishTask(id, "dismissed"),
  deleteTask,
};
