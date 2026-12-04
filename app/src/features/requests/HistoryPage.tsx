import EmptyState from "@components/EmptyState";
import PageHeader from "@components/PageHeader";
import SkeletonRows from "@components/Skeleton";
import { useToast } from "@components/toast/toastContext";
import { useState } from "react";
import { cn } from "@lib/cn";
import { narrowPageClass, sectionCardClass, tableHeadClass, toggleChipClass } from "@styles/ui";
import { useAuth } from "../login/useAuth";
import RequestRow from "./components/RequestRow";
import { useRequests } from "./hooks";
import type { HoursLogRequest, RequestType } from "./types";
import { hoursDigest, requestColumns } from "./utils";

type StatusFilter = "pending" | "all";
type TypeFilter = RequestType | "all";

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "pending", label: "Waiting for approval" },
  { id: "all", label: "All" },
];

const TYPE_FILTERS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "All types" },
  { id: "hours", label: "Hours Log" },
  { id: "profile", label: "Profile" },
  { id: "form", label: "Award Form" },
];

/** One group of filter chips, styled like the Tickets page filters */
function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
  counts,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  counts?: Partial<Record<T, number>>;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = value === o.id;
        const count = counts?.[o.id] ?? 0;

        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={cn(toggleChipClass(active), "flex items-center gap-1 px-3 font-medium")}>
            {o.label}
            {count > 0 && (
              <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-primary text-white" : "bg-line")}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Request History: profile updates and hour logs in one table, each tagged with
 * its type and with an "Additional Information" column (the logged work, or the
 * profile changes).
 * - Admins see everyone's requests, opening on the ones waiting for approval,
 *   and approve / reject them here
 * - Everyone else sees their own requests and the admin's notes
 */
export default function HistoryPage() {
  const { user } = useAuth();
  const { requests, loading, error, review } = useRequests();
  const toast = useToast();

  async function reviewAndConfirm(id: string, decision: Parameters<typeof review>[1], note?: string) {
    const ok = await review(id, decision, note);
    if (ok) toast(decision === "approved" ? "Request approved" : "Request rejected");
    return ok;
  }
  const isAdmin = user?.role === "admin";

  const [status, setStatus] = useState<StatusFilter>(isAdmin ? "pending" : "all");
  const [type, setType] = useState<TypeFilter>("all");

  const ofType = type === "all" ? requests : requests.filter((r) => r.type === type);
  const visible = status === "all" ? ofType : ofType.filter((r) => r.status === "pending");
  const pendingCount = ofType.filter((r) => r.status === "pending").length;

  const waitingHours = hoursDigest(
    requests.filter((r): r is HoursLogRequest => r.type === "hours" && r.status === "pending"),
  );

  return (
    <div className={narrowPageClass}>
      <PageHeader
        title="Request History"
        description={isAdmin ? "Profile updates, hour logs and award forms across all users." : "Your profile updates, hour logs and award forms."}
      />

      {isAdmin && waitingHours && (
        <p role="status" className="rounded-card border-l-3 border-primary bg-primary-light px-3.5 py-2.5 text-caption">
          <strong>{waitingHours.title}.</strong> {waitingHours.body}
        </p>
      )}

      {error && <p className="text-caption text-danger">{error}</p>}

      <div className={sectionCardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <FilterChips
            label="Filter by status"
            options={STATUS_FILTERS}
            value={status}
            onChange={setStatus}
            counts={{ pending: pendingCount }}
          />
          <FilterChips label="Filter by type" options={TYPE_FILTERS} value={type} onChange={setType} />
        </div>

        {loading ? (
          <SkeletonRows rows={4} label="Loading requests" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="history"
            message={status === "pending" ? "Nothing is waiting for approval" : "No requests yet"}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {requestColumns(isAdmin).map((h) => (
                    <th key={h} className={tableHeadClass}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-divider text-caption">
                {visible.map((req) => (
                  <RequestRow key={req.id} request={req} isAdmin={isAdmin} onReview={reviewAndConfirm} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
