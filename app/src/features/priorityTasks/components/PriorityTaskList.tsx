import EmptyState from "@components/EmptyState";
import SkeletonRows from "@components/Skeleton";
import { useState } from "react";
import { cn } from "@lib/cn";
import { inputClass, sectionCardClass } from "@styles/ui";
import { pageOf } from "../../admin/utils";
import type { AssignableUser } from "../hooks";
import { PRIORITY_PAGE_SIZE } from "../mockData";
import type { InternalPage, PriorityTask, PriorityTaskInput } from "../types";
import { filterByUser } from "../utils";
import PriorityTaskRow from "./PriorityTaskRow";

interface PriorityTaskListProps {
  heading: string;
  tasks: PriorityTask[];
  emptyText: string;
  loading: boolean;
  users: AssignableUser[];
  pages: InternalPage[];
  onUpdate: (id: string, input: PriorityTaskInput) => Promise<string | null>;
  onClose: (id: string) => Promise<string | null>;
  onDismiss: (id: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<string | null>;
}

const PAGE_BUTTON = "rounded-md border px-3 py-1 font-semibold text-primary disabled:text-slate-400";

/** A filterable (by user name) list of priority tasks, 5 per page with Back / Next */
export default function PriorityTaskList({ heading, tasks, emptyText, loading, ...rowProps }: PriorityTaskListProps) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const matching = filterByUser(tasks, query);
  const view = pageOf(matching, page, PRIORITY_PAGE_SIZE);

  return (
    <div className={sectionCardClass}>
      <div className="flex flex-col gap-2.5 border-b px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-bold">{heading}</h2>
        <input
          type="search"
          aria-label="Filter by user name"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder="Filter by user name…"
          className={cn(inputClass, "text-caption sm:w-64")}
        />
      </div>

      {loading ? (
        <SkeletonRows rows={3} label="Loading priority tasks" />
      ) : view.items.length === 0 ? (
        <EmptyState icon="priority" message={query.trim() ? `No tasks for users matching “${query.trim()}”` : emptyText} />
      ) : (
        <ul className="divide-y divide-divider">
          {view.items.map((task) => (
            <PriorityTaskRow key={task.id} task={task} {...rowProps} />
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between border-t px-5 py-3 text-caption">
        <span className="text-muted">{matching.length ? `Showing ${view.from}–${view.to} of ${matching.length}` : "Nothing to show"}</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={view.page === 0} onClick={() => setPage(view.page - 1)} className={PAGE_BUTTON}>
            Back
          </button>
          <span className="text-muted">
            Page {view.page + 1} of {view.pages}
          </span>
          <button
            type="button"
            disabled={view.page >= view.pages - 1}
            onClick={() => setPage(view.page + 1)}
            className={PAGE_BUTTON}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
