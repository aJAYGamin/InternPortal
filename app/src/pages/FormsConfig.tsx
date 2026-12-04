import EmptyState from "@components/EmptyState";
import SkeletonRows from "@components/Skeleton";
import { useState } from "react";
import { Link } from "react-router";
import PageHeader from "@components/PageHeader";
import { narrowPageClass, primaryButtonClass, sectionCardClass } from "@styles/ui";
import FormEditor from "../features/forms/components/FormEditor";
import { useForms } from "../features/forms/hooks";
import { taskDate } from "../features/priorityTasks/utils";
import { useTitles } from "../features/titles/hooks";

/**
 * Admin-only Forms page: award forms given to everyone with the chosen titles.
 * Edit one (or create a new one) below the list; Preview opens it as the awardee sees it.
 * To ask a user to fill one in, create a priority task that links to the form.
 */
export default function FormsConfigPage() {
  const { forms, loading, save } = useForms();
  const { titles, nameOf } = useTitles();
  // null = editor closed, "new" = new form, otherwise the form id
  const [editing, setEditing] = useState<string | null>(null);
  const editingForm = forms.find((f) => f.id === editing);

  return (
    <div className={narrowPageClass}>
      <PageHeader
        title="Forms"
        description="Award forms for everyone with the chosen titles. Submissions go to Request History for review. Link a form from a priority task to ask someone to fill it in."
      />

      <div className={sectionCardClass}>
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-bold">Award forms</h2>
          <button type="button" onClick={() => setEditing("new")} className={primaryButtonClass}>
            + New form
          </button>
        </div>
        {loading ? (
          <SkeletonRows rows={3} label="Loading forms" />
        ) : forms.length === 0 ? (
          <EmptyState icon="forms" message="No forms yet" hint="Create one with + New form." />
        ) : (
          <ul className="divide-y divide-divider">
            {forms.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{f.name}</div>
                  <div className="text-xs text-muted">
                    {f.titleIds.length ? f.titleIds.map(nameOf).filter(Boolean).join(", ") : "Not given to any title"} · version {f.version} ·
                    updated {taskDate(f.updatedAt)}
                  </div>
                </div>
                <Link to={`/forms/${f.id}`} className="rounded-md border px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary-light">
                  Preview
                </Link>
                <button
                  type="button"
                  onClick={() => setEditing(f.id)}
                  aria-label={`Edit ${f.name}`}
                  className="rounded-md border px-2.5 py-1 text-xs font-semibold hover:bg-hover">
                  Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && (editing === "new" || editingForm) && (
        <FormEditor
          key={editing}
          form={editingForm}
          titles={titles}
          // After the first save the draft carries its id, so later saves update the same form
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
