import { useEffect, useState } from "react";
import { PRIORITY_TASKS_KEY, subscribe } from "../../lib/mockStore";
import { priorityTasksApi } from "../../lib/priorityTasksApi";
import type { AuthError } from "../../lib/supabase.types";
import type { PriorityTask, PriorityTaskInput } from "./types";

/** The signed-in user's in-progress priority tasks; refreshes when an admin changes them */
export function useMyPriorityTasks() {
  const [tasks, setTasks] = useState<PriorityTask[]>([]);

  useEffect(() => {
    const load = () => priorityTasksApi.listMyTasks().then(({ data }) => setTasks(data));
    load();
    return subscribe(PRIORITY_TASKS_KEY, load);
  }, []);

  return tasks;
}

export interface AssignableUser {
  id: string;
  name: string;
  email: string;
  title: string;
}

/**
 * Admin view of every priority task plus the actions. Each action resolves to an
 * error message, or null when it went through; the list refreshes on its own.
 */
export function usePriorityTasksAdmin() {
  const [tasks, setTasks] = useState<PriorityTask[]>([]);
  const [users, setUsers] = useState<AssignableUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = () =>
      priorityTasksApi.listAllTasks().then(({ data }) => {
        setTasks(data);
        setLoading(false);
      });

    load();
    priorityTasksApi.listAssignableUsers().then(({ data }) => setUsers(data));
    return subscribe(PRIORITY_TASKS_KEY, load);
  }, []);

  const run = async (call: Promise<{ error: AuthError | null }>, fallback: string) => {
    const { error } = await call;
    return error ? error.message || fallback : null;
  };

  return {
    tasks,
    users,
    loading,
    current: tasks.filter((t) => t.status === "in_progress"),
    history: tasks.filter((t) => t.status !== "in_progress"),
    create: (input: PriorityTaskInput) => run(priorityTasksApi.createTask(input), "Could not create the task"),
    update: (id: string, input: PriorityTaskInput) => run(priorityTasksApi.updateTask(id, input), "Could not save the task"),
    close: (id: string) => run(priorityTasksApi.closeTask(id), "Could not close the task"),
    dismiss: (id: string) => run(priorityTasksApi.dismissTask(id), "Could not dismiss the task"),
    remove: (id: string) => run(priorityTasksApi.deleteTask(id), "Could not delete the task"),
  };
}
