import Avatar from "@icons/Avatar";
import { cn } from "@lib/cn";
import type { User } from "../../../lib/supabase.types";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "../../login/mockData";
import { useTitles } from "../../titles/hooks";
import type { ProfileDraft } from "../types";

/**
 * Left-hand summary card on the profile page. Shows what the user is typing as they
 * type (name, phone, skills, languages) next to the admin-managed role, title and department.
 */
export default function ProfileCard({ user, draft }: { user: User; draft: ProfileDraft }) {
  const { nameOf } = useTitles();
  const name = draft.name.trim() || "Your name";
  const preferred = draft.preferredName.trim();
  // Admins have neither a title nor a department
  const showsTitle = user.role !== "admin";

  const details: [string, string][] = [
    ["Email", user.email],
    ["Phone", draft.phone.trim() || "—"],
    ...(showsTitle
      ? ([
          ["Title", nameOf(user.titleId) || "Not assigned yet"],
          ["Department", user.department || "Not set"],
        ] as [string, string][])
      : []),
  ];

  return (
    <aside aria-label="Profile summary" className="overflow-hidden rounded-card border bg-white">
      <div className="h-16 bg-primary-light" />
      <div className="-mt-10 flex flex-col items-center px-5 pb-5 text-center">
        <div className="rounded-full ring-4 ring-white">
          <Avatar name={name} size={80} />
        </div>
        <h2 className="mt-3 text-lg leading-tight font-extrabold">{name}</h2>
        {preferred && preferred !== name && <p className="text-sm text-muted">Goes by {preferred}</p>}
        <span
          className={cn(
            "mt-2 rounded-full border px-2.5 py-0.5 text-2xs font-bold tracking-wider",
            user.role ? ROLE_BADGE_CLASSES[user.role] : "bg-neutral-100 text-neutral-500",
          )}>
          {user.role ? ROLE_LABELS[user.role].toUpperCase() : "NO ROLE"}
        </span>
      </div>

      <dl className="flex flex-col gap-2.5 border-t px-5 py-4 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 truncate text-right font-semibold" title={value}>
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <ChipGroup label="Skills" items={draft.skills} />
      <ChipGroup label="Languages" items={draft.languages} />

      <p className="border-t px-5 py-3 text-2xs text-subtle">
        Role{showsTitle && ", title and department"} {showsTitle ? "are" : "is"} set by an administrator.
      </p>
    </aside>
  );
}

function ChipGroup({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;

  return (
    <div className="border-t px-5 py-3.5">
      <h3 className="mb-2 text-xs font-semibold text-muted">{label}</h3>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li key={item} className="rounded-md bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
