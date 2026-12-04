/**
 * localStorage-backed lists shared by the mock APIs (requests, tickets).
 * Stand-in for real tables until Supabase is connected.
 */

/** In-app notices for every user; read by `requestsApi.listNotifications` */
export const NOTIFICATIONS_KEY = "mock-notifications";

/**
 * Every request an admin reviews (profile updates and hour logs).
 * The key predates hour logs; it is kept so existing profile requests survive.
 */
export const REQUESTS_KEY = "mock-profile-requests";

/** Admin-managed titles (the key that groups users); read by the auth mock and `titlesApi` */
export const TITLES_KEY = "mock-titles";

/** One group chat per title */
export const GROUP_CHATS_KEY = "mock-group-chats";

/** Admin-editable award forms */
export const FORMS_KEY = "mock-forms";

/** Priority tasks, in progress and history */
export const PRIORITY_TASKS_KEY = "mock-priority-tasks";

/** Each user's weekly availability and date exceptions */
export const AVAILABILITY_KEY = "mock-availability";

/** Events and meetings added on the Schedule page */
export const EVENTS_KEY = "mock-events";

/** Dashboard announcements, each with who can see it */
export const ANNOUNCEMENTS_KEY = "mock-announcements";

/** Ids of the users who have finished or closed the dashboard walkthrough */
export const TOUR_SEEN_KEY = "mock-tour-seen";

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

/** Returns `fallback` (default: empty) until something has been written under `key` */
export function readList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeList<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // storage unavailable — changes are lost on reload
  }
  listeners.get(key)?.forEach((listener) => listener());
}

/**
 * Calls `listener` whenever `key` is written, in this tab or another one
 * (stand-in for Supabase realtime). Returns the unsubscribe function.
 */
export function subscribe(key: string, listener: Listener): () => void {
  const forKey = listeners.get(key) ?? new Set<Listener>();
  forKey.add(listener);
  listeners.set(key, forKey);

  const onStorage = (e: StorageEvent) => {
    if (e.key === key) listener();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    forKey.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
