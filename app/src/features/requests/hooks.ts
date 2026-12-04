import { useEffect, useState } from "react";
import { NOTIFICATIONS_KEY, REQUESTS_KEY, subscribe } from "../../lib/mockStore";
import { requestsApi } from "../../lib/requestsApi";
import type { PortalRequest, ReviewDecision, UserNotification } from "./types";

/**
 * Requests of every type (profile updates and hour logs) visible to the signed-in
 * user: all for admins, their own for everyone else. Refreshes when requests change.
 */
export function useRequests() {
  const [requests, setRequests] = useState<PortalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      requestsApi.listRequests().then(({ data, error }) => {
        setRequests(data);
        setError(error?.message ?? "");
        setLoading(false);
      });

    load();
    // e.g. an intern logging hours in another tab
    return subscribe(REQUESTS_KEY, load);
  }, []);

  /** Returns true when the review went through */
  async function review(id: string, decision: ReviewDecision, note?: string) {
    const { data, error } = await requestsApi.reviewRequest(id, decision, note);

    if (error || !data) {
      setError(error?.message ?? "Review failed");
      return false;
    }

    setError("");
    setRequests((rs) => rs.map((r) => (r.id === id ? data : r)));
    return true;
  }

  return { requests, loading, error, review };
}

/**
 * Notices for the signed-in user (request outcomes, ticket alerts and, for admins,
 * the hour logs waiting for approval). Refreshes when notices change, so the
 * waiting count drops as soon as an admin reviews a log.
 */
export function useNotifications() {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  useEffect(() => {
    const load = () => requestsApi.listNotifications().then(({ data }) => setNotifications(data));

    load();
    return subscribe(NOTIFICATIONS_KEY, load);
  }, []);

  async function dismiss(id: number) {
    setNotifications((ns) => ns.filter((n) => n.id !== id));
    await requestsApi.dismissNotification(id);
  }

  return { notifications, dismiss };
}
