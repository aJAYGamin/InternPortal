import { useEffect, useState } from "react";
import { priorityTasksApi } from "../../lib/priorityTasksApi";
import { supabase } from "../../lib/supabase";
import type { FormTemplate } from "../forms/types";
import type { User } from "../../lib/supabase.types";
import type { UserRole } from "../login/types";

const loadUsers = () => supabase.auth.admin.listUsers();

/** Fields an admin sets on an account */
export type AccountUpdate = Partial<Pick<User, "role" | "titleId" | "department" | "canScheduleEvents" | "canPostAnnouncements">>;

export interface NewAccount {
  email: string;
  password: string;
  role: UserRole;
  /** Required for everyone but admins */
  titleId: string | null;
  department: string;
}

export function useAdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadUsers().then(({ data, error }) => {
      setUsers(data.users);
      setError(error?.message ?? "");
      setLoading(false);
    })
  }, []);

  /**
   * Creates the account; for each of `formTasks` the new user also gets a priority
   * task linking to that award form. Resolves to the error, or null.
   */
  async function createUser(input: NewAccount, formTasks: FormTemplate[] = []) {
    const { data, error } = await supabase.auth.admin.createUser(input);
    const created = data.user;

    if (created) {
      setUsers((us) => [...us, created]);
      for (const form of formTasks) {
        await priorityTasksApi.createTask({
          title: `Complete your ${form.awardName} form`,
          userId: created.id,
          description: "Fill in and sign your award acceptance form.",
          link: { kind: "internal", target: `/forms/${form.id}` },
        });
      }
    }

    return error;
  }

  async function reload() {
    const { data } = await loadUsers();
    setUsers(data.users);
  }

  /** Role, title or department change; shown right away and rolled back if it's refused. Returns true when saved. */
  async function updateAccount(id: string, attrs: AccountUpdate) {
    setUsers((us) => us.map((u) => (u.id === id ? { ...u, ...attrs } : u)));
    const { data, error } = await supabase.auth.admin.updateUserById(id, attrs);

    if (error || !data.user) {
      setError(error?.message ?? "Could not update the account");
      await reload();
      return false;
    }

    setError("");
    const saved = data.user;
    setUsers((us) => us.map((u) => (u.id === id ? saved : u)));
    return true;
  }

  const setRole = (id: string, role: UserRole) => updateAccount(id, { role });

  return { users, loading, error, createUser, setRole, updateAccount, reload };
}
