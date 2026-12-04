import { useAnnouncements } from "../features/announcements/hooks";
import type { Announcement } from "../features/announcements/types";
import { useCalendarEvents } from "../features/calendar/hooks";
import { CALENDAR_EVENTS } from "../features/calendar/mockData";
import { useDmConversations } from "../features/dms/hooks/useConversation";
import { useTitleGroupChats } from "../features/dms/hooks/useTitleGroupChats";
import { useAuth } from "../features/login/useAuth";
import { DM_USERS, INITIAL_DMS, ME_ID } from "../features/dms/mockData";
import { useHoursEntries } from "../features/hoursLog/hooks";
import { useDocs } from "../features/quickDocs/hooks";
import { QUICK_DOCS } from "../features/quickDocs/mockData";
import { useQuickLinks } from "../features/quickLinks/hooks";
import { QUICK_LINKS } from "../features/quickLinks/mockData";
import { useNotifications } from "../features/requests/hooks";
import { useScheduledEvents } from "../features/schedule/hooks";
import { toCalendarEvents } from "../features/schedule/utils";
import { useTickets } from "../features/tickets/hooks";
import { useTodos } from "../features/todo/hooks";
import { INITIAL_TODOS } from "../features/todo/mockData";
import { ticketTodos } from "../features/todo/utils";
import type { NotificationKind } from "../features/requests/types";

/** Announcement tag shown for each kind of pinned notice */
const NOTICE_TAGS: Record<NotificationKind, string> = {
  approved: "Approved",
  rejected: "Rejected",
  ticket: "Ticket",
  ticketClaimed: "Claimed",
  ticketAssigned: "Assigned",
  ticketUnclaimed: "Unclaimed",
  ticketResolved: "Resolved",
  hoursPending: "Hours Approval",
  formSubmitted: "Award Form",
  event: "Event",
  meeting: "Meeting",
  eventCancelled: "Cancelled",
};

/** Where a notice's button leads, for kinds the user can act on */
const NOTICE_ACTIONS: Partial<Record<NotificationKind, { label: string; to: string }>> = {
  hoursPending: { label: "Review in Request History", to: "/history" },
  formSubmitted: { label: "Review in Request History", to: "/history" },
  event: { label: "View in Schedule", to: "/schedule" },
  meeting: { label: "View in Schedule", to: "/schedule" },
};

/**
 * Creates every feature store the portal pages share.
 *
 * It lives in the layout (not in each page) so switching between Dashboard,
 * Messages, Hours and Organization keeps what the user typed, and so the
 * sidebar can show the unread message and open ticket counts.
 */
export function usePortalStores() {
  // Profile-request decisions and ticket alerts are pinned to the top of the announcements;
  // the admins' "hour logs waiting for approval" roll-up goes first of all
  const { notifications, dismiss } = useNotifications();
  const notices: Announcement[] = [
    ...notifications.filter((n) => n.kind === "hoursPending"),
    ...notifications.filter((n) => n.kind !== "hoursPending"),
  ].map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    date: new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    tag: NOTICE_TAGS[n.kind],
    pinned: true,
    action: NOTICE_ACTIONS[n.kind],
  }));

  const { user } = useAuth();
  const announcements = useAnnouncements(notices, dismiss);
  const tickets = useTickets();
  // Claimed and assigned tickets show up on the Team To-Do list until they're resolved
  const todos = useTodos(INITIAL_TODOS, ticketTodos(tickets.tickets, user?.id ?? ""));
  // Events and meetings from the Schedule page appear on the calendar of everyone invited
  const schedule = useScheduledEvents();
  const calendar = useCalendarEvents(CALENDAR_EVENTS, toCalendarEvents(schedule.events));
  const docs = useDocs(QUICK_DOCS);
  const quickLinks = useQuickLinks(QUICK_LINKS);
  const hours = useHoursEntries();
  // The Messages page opens on the first conversation, like the design
  const dms = useDmConversations(ME_ID, INITIAL_DMS, INITIAL_DMS[0]?.id ?? null);
  // The group chat of the signed-in user's title joins the conversation list
  useTitleGroupChats(
    dms.mergeConversations,
    { id: ME_ID, displayName: user?.profile?.name || DM_USERS[ME_ID]?.displayName || "You" },
    user?.id,
  );

  return { announcements, todos, calendar, docs, quickLinks, hours, dms, tickets };
}

export type PortalStores = ReturnType<typeof usePortalStores>;
