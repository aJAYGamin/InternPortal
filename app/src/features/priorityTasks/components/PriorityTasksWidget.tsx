import { useState } from "react";
import EmptyState from "@components/EmptyState";
import { cn } from "@lib/cn";
import type { PriorityTask } from "../types";
import { taskDate } from "../utils";
import PriorityLinkButton from "./PriorityLinkButton";

/**
 * White dashboard card with a red bar (above the availability card) listing the user's
 * in-progress priority tasks. Each title has an arrow button that opens / closes its description and link.
 * Grows with the list (no scrolling). Always shown: with no tasks it says so.
 */
export default function PriorityTasksWidget({ tasks }: { tasks: PriorityTask[] }) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setOpenIds((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section aria-labelledby="priority-tasks-heading" className="overflow-hidden rounded-card border border-l-4 border-l-danger bg-white">
      <div className="flex items-center gap-2 border-b border-divider px-5 py-3.5">
        <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-danger text-xs font-black text-white">
          !
        </span>
        <h2 id="priority-tasks-heading" className="font-bold">
          Priority tasks
        </h2>
        {tasks.length > 0 && <span className="rounded-full bg-red-50 px-2 py-px text-xs font-bold text-danger">{tasks.length}</span>}
      </div>

      {tasks.length === 0 ? (
        <EmptyState compact icon="priority" message="No priority tasks right now" />
      ) : (
        <ul className="divide-y divide-divider">
          {tasks.map((task) => {
            const open = openIds.has(task.id);
            const panelId = `priority-${task.id}`;
  
            return (
              <li key={task.id}>
                <div className="flex items-start gap-2.5 px-5 py-2.5">
                  <span className="min-w-0 flex-1 text-sm leading-snug font-semibold">{task.title}</span>
                  <button
                    type="button"
                    onClick={() => toggle(task.id)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={`${open ? "Hide" : "Show"} details for ${task.title}`}
                    className="flex size-6.5 shrink-0 items-center justify-center rounded-md border text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-danger">
                    <span aria-hidden="true" className={cn("text-lg leading-none transition-transform", open ? "-rotate-90" : "rotate-90")}>
                      ›
                    </span>
                  </button>
                </div>
  
                {open && (
                  <div id={panelId} className="flex flex-col gap-2 bg-slate-50 px-5 py-3">
                    {task.description ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{task.description}</p>
                    ) : (
                      <p className="text-sm text-muted">No extra details.</p>
                    )}
                    {task.link && <PriorityLinkButton link={task.link} className="self-start bg-danger text-white hover:bg-red-700" />}
                    <div className="text-xs text-muted">
                      From {task.createdByName} · {taskDate(task.createdAt)}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
