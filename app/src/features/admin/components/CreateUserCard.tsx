import { useToast } from "@components/toast/toastContext";
import { useState } from "react";
import { cn } from "@lib/cn";
import { inputClass, labelClass, primaryButtonClass, sectionCardClass } from "@styles/ui";
import type { AuthError } from "../../../lib/supabase.types";
import { ROLE_LABELS } from "../../login/mockData";
import type { UserRole } from "../../login/types";
import type { FormTemplate } from "../../forms/types";
import type { TitleWithCount } from "../../titles/types";
import type { NewAccount } from "../hooks";
import { ROLE_CHOICES, roleFrom } from "../utils";

interface CreateUserCardProps {
  titles: TitleWithCount[];
  /** Award forms; those given to the chosen title can be sent as priority tasks */
  forms?: FormTemplate[];
  /** Resolves to the error, or null when the account was created */
  onCreate: (input: NewAccount, formTasks: FormTemplate[]) => Promise<AuthError | null>;
}

const FIELD = cn(inputClass, "w-full text-caption");

/**
 * Create New User card. Everyone but an admin needs a title (picked from the
 * admin-managed list) and optionally a department; the account joins that title's group
 * chat straight away. Interns can be made Intern Leaders with a checkbox.
 */
export default function CreateUserCard({ titles, forms = [], onCreate }: CreateUserCardProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("intern");
  const [leader, setLeader] = useState(false);
  const [titleId, setTitleId] = useState("");
  const [department, setDepartment] = useState("");
  const [error, setError] = useState("");
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [sendFormTasks, setSendFormTasks] = useState(true);

  const needsTitle = role !== "admin";
  // Award forms the chosen title gets; offered as priority tasks for the new user
  const titleForms = needsTitle && titleId ? forms.filter((f) => f.titleIds.includes(titleId)) : [];

  async function create(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return setError("Email is required");
    if (!password.trim()) return setError("Password is required");
    if (needsTitle && !titleId) return setError("Choose a title");

    setCreating(true);
    const formTasks = sendFormTasks ? titleForms : [];
    const err = await onCreate(
      {
        email,
        password: password.trim(),
        role: roleFrom(role, leader),
        titleId: needsTitle ? titleId : null,
        department: needsTitle ? department.trim() : "",
      },
      formTasks,
    );
    setCreating(false);

    if (err) return setError(err.message);

    const groupName = titles.find((t) => t.id === titleId)?.name;
    const tasks = formTasks.length ? ` and given ${formTasks.length} priority task${formTasks.length === 1 ? "" : "s"}` : "";
    toast(`${email.trim()} created${needsTitle && groupName ? `, added to the ${groupName} group chat` : ""}${tasks}`);
    setEmail("");
    setPassword("");
    setLeader(false);
    setDepartment("");
    setError("");
  }

  const clearError = () => setError("");

  return (
    <div className={sectionCardClass}>
      <div className="border-b px-6 py-4">
        <h2 className="font-bold">Create New User</h2>
        <p className="mt-0.5 text-caption text-muted">
          Only admins can create accounts. Interns and NorthStar members get a title (and an optional department); the user can't
          change them.
        </p>
      </div>

      <form onSubmit={create} className="flex flex-col gap-3 px-6 py-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="new-email" className={labelClass}>
              Email
            </label>
            <input
              id="new-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError();
              }}
              placeholder="user@portal.com"
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="new-password" className={labelClass}>
              Password
            </label>
            <input
              id="new-password"
              type="text"
              autoComplete="off"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError();
              }}
              placeholder="temporary password"
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="new-role" className={labelClass}>
              Role
            </label>
            <select
              id="new-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as UserRole);
                clearError();
              }}
              className={FIELD}>
              {ROLE_CHOICES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {needsTitle && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="new-title" className={labelClass}>
                Title <span className="text-danger">*</span>
              </label>
              <select
                id="new-title"
                value={titleId}
                onChange={(e) => {
                  setTitleId(e.target.value);
                  clearError();
                }}
                className={FIELD}>
                <option value="">Choose a title…</option>
                {titles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-department" className={labelClass}>
                Department <span className="font-normal tracking-normal text-subtle">(optional)</span>
              </label>
              <input
                id="new-department"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  clearError();
                }}
                placeholder="e.g. Engineering"
                className={FIELD}
              />
            </div>
            {role === "intern" && (
              <label className="flex items-center gap-2 self-end pb-2 text-caption font-semibold">
                <input
                  type="checkbox"
                  checked={leader}
                  onChange={(e) => setLeader(e.target.checked)}
                  className="size-4 cursor-pointer accent-primary"
                />
                Make this intern an Intern Leader
              </label>
            )}
          </div>
        )}

        {titleForms.length > 0 && (
          <label className="flex items-start gap-2 rounded-card border border-red-200 bg-red-50 px-3 py-2 text-caption">
            <input
              type="checkbox"
              checked={sendFormTasks}
              onChange={(e) => setSendFormTasks(e.target.checked)}
              className="mt-0.5 size-4 cursor-pointer accent-primary"
            />
            <span>
              Add a priority task asking them to complete{" "}
              <strong>{titleForms.map((f) => f.name).join(", ")}</strong> (shown in red on their dashboard)
            </span>
          </label>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={creating} className={cn(primaryButtonClass, "text-caption font-bold")}>
            {creating ? "Creating…" : "Create"}
          </button>
          {error && <p className="text-caption text-danger">{error}</p>}
        </div>
      </form>
    </div>
  );
}
