import Avatar from "@icons/Avatar";
import { cn } from "@lib/cn";
import { pillClass } from "@styles/ui";
import type { PortalRequest, ReviewDecision } from "../types";
import { REQUEST_NOUN, REQUEST_TYPE_META, STATUS_META, formatDate } from "../utils";
import RequestDetails from "./RequestDetails";
import RequestReviewActions from "./RequestReviewActions";

interface RequestRowProps {
  request: PortalRequest;
  /** Admins see who sent it and can review pending requests; others see the admin's note */
  isAdmin: boolean;
  onReview: (id: string, decision: ReviewDecision, note?: string) => Promise<unknown>;
}

const CELL = "px-5 py-3.5 align-top";

/** One row of the Request History table; cells follow `requestColumns` in utils */
export default function RequestRow({ request, isAdmin, onReview }: RequestRowProps) {
  const status = STATUS_META[request.status];
  const type = REQUEST_TYPE_META[request.type];
  const who = request.userName || request.userEmail;

  return (
    <tr>
      <td className={CELL}>
        <span className={cn(pillClass, type.className, "whitespace-nowrap")}>{type.label}</span>
      </td>
      {isAdmin && (
        <td className={CELL}>
          <div className="flex items-center gap-2">
            <Avatar name={who} size={28} />
            <div>
              <div className="font-semibold">{who}</div>
              <div className="text-2xs text-muted">{request.userEmail}</div>
            </div>
          </div>
        </td>
      )}
      <td className={cn(CELL, "whitespace-nowrap")}>{formatDate(request.submittedAt)}</td>
      <td className={CELL}>
        <span className={cn(pillClass, status.className)}>{status.label}</span>
      </td>
      <td className={CELL}>
        <RequestDetails request={request} />
      </td>
      {isAdmin ? (
        <td className={CELL}>
          {request.status === "pending" ? (
            <RequestReviewActions
              requestId={request.id}
              subject={`${REQUEST_NOUN[request.type]} from ${who}`}
              onReview={(decision, note) => onReview(request.id, decision, note)}
            />
          ) : (
            <div className="whitespace-nowrap">
              {request.reviewedAt ? formatDate(request.reviewedAt) : "—"}
              {request.adminNote && <div className="max-w-55 text-xs whitespace-normal text-muted">“{request.adminNote}”</div>}
            </div>
          )}
        </td>
      ) : (
        <td className={cn(CELL, "max-w-55 text-muted")}>{request.adminNote || "—"}</td>
      )}
    </tr>
  );
}
