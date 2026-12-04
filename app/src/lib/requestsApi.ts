import type { AuthError } from "./supabase.types";
import type { MockUser, Profile } from "../features/login/types";
import type {
  AwardFormRequest,
  HoursLogRequest,
  PortalRequest,
  ProfileUpdateRequest,
  ReviewDecision,
  UserNotification,
} from "../features/requests/types";
import { DEMO_INTERN_ID, INITIAL_HOURS } from "../features/hoursLog/mockData";
import { hoursDigest } from "../features/requests/utils";
import { NOTIFICATIONS_KEY, REQUESTS_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers, writeUsers } from "./supabase";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export const displayName = (u: MockUser) => u.profile?.name || u.email;

/** Profile requests saved before requests had a `type` */
type LegacyProfileRequest = Omit<ProfileUpdateRequest, "type"> & { type?: undefined };

/** The demo intern's already-approved hours, used until the first request is saved */
function seedRequests(): PortalRequest[] {
  const intern = readUsers().find((u) => u.id === DEMO_INTERN_ID);
  if (!intern) return [];

  return INITIAL_HOURS.map((log, i) => {
    const at = new Date(log.date + "T17:00:00").toISOString();
    return {
      id: `seed-hours-${i + 1}`,
      type: "hours",
      userId: intern.id,
      userEmail: intern.email,
      userName: displayName(intern),
      submittedAt: at,
      status: "approved",
      reviewedAt: at,
      log,
    };
  });
}

/** Every request of every type, in the order they were saved */
export function readRequests(): PortalRequest[] {
  return readList<PortalRequest | LegacyProfileRequest>(REQUESTS_KEY, seedRequests()).map((r) =>
    r.type === undefined ? { ...r, type: "profile" } : r,
  );
}

export function writeRequests(requests: PortalRequest[]) {
  writeList(REQUESTS_KEY, requests);
}

/**
 * Admins get one rolling notice about pending hour logs instead of one per log,
 * naming each intern who is waiting and how many logs they sent.
 * - `reopen` (a new log came in): every admin gets it, even one who dismissed it
 * - otherwise (a log was reviewed): it is only updated for admins who still have it
 * It is removed for everyone once nothing is pending.
 */
export function refreshHoursDigest(reopen: boolean) {
  const pending = readRequests().filter((r): r is HoursLogRequest => r.type === "hours" && r.status === "pending");
  const digest = hoursDigest(pending);

  const all = readList<UserNotification>(NOTIFICATIONS_KEY);
  const rest = all.filter((n) => n.kind !== "hoursPending");
  // Keep each admin's notice id so the dashboard keeps it expanded / collapsed as it was
  const current = new Map(all.filter((n) => n.kind === "hoursPending").map((n) => [n.userId, n.id]));

  if (!digest) return writeList(NOTIFICATIONS_KEY, rest);

  const recipients = reopen ? readUsers().filter((u) => u.role === "admin").map((u) => u.id) : [...current.keys()];
  const createdAt = new Date().toISOString();
  const base = Date.now() * 1000;
  const notices: UserNotification[] = recipients.map((userId, i) => ({
    id: current.get(userId) ?? base + i,
    userId,
    kind: "hoursPending",
    createdAt,
    ...digest,
  }));

  writeList(NOTIFICATIONS_KEY, [...rest, ...notices]);
}

/** Non-admins call this instead of updateUser once they already have a profile */
async function submitProfileUpdate(newProfile: Profile): Promise<Result<ProfileUpdateRequest | null>> {
  await delay(300);

  const session = readSession();
  const me = session && readUsers().find((u) => u.id === session.user.id);
  if (!me?.profile) return { data: null, error: fail("Complete your profile first", 400) };
  if (me.role === "admin") return { data: null, error: fail("Admins update their profile directly", 400) };

  const requests = readRequests();
  if (requests.some((r) => r.type === "profile" && r.userId === me.id && r.status === "pending")) {
    return { data: null, error: fail("You already have a profile update waiting for review", 409) };
  }

  const request: ProfileUpdateRequest = {
    id: crypto.randomUUID(),
    type: "profile",
    userId: me.id,
    userEmail: me.email,
    userName: me.profile.name,
    submittedAt: new Date().toISOString(),
    status: "pending",
    oldProfile: me.profile,
    newProfile,
  };
  writeRequests([...requests, request]);

  return { data: request, error: null };
}

/** Requests of every type. Admins see everyone's; everyone else only their own. Newest first. */
async function listRequests(): Promise<Result<PortalRequest[]>> {
  await delay(200);

  const me = readSession()?.user;
  if (!me) return { data: [], error: fail("Not signed in", 401) };

  const all = readRequests();
  const visible = me.role === "admin" ? all : all.filter((r) => r.userId === me.id);

  return { data: visible.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)), error: null };
}

/** Approving a profile request applies the new profile; both outcomes notify the user */
function finishProfileReview(req: ProfileUpdateRequest) {
  if (req.status === "approved") {
    writeUsers(readUsers().map((u) => (u.id === req.userId ? { ...u, profile: req.newProfile } : u)));
  }

  const submitted = shortDate(req.submittedAt);
  const notification: UserNotification = {
    id: Date.now(),
    userId: req.userId,
    kind: req.status === "approved" ? "approved" : "rejected",
    createdAt: new Date().toISOString(),
    ...(req.status === "approved"
      ? {
        title: "Profile Update Approved",
        body: `Your profile update request (submitted ${submitted}) has been approved by an administrator. Your profile is now live.`,
      }
      : {
        title: "Profile Update Not Approved",
        body: `Your profile update request (submitted ${submitted}) was not approved.${req.adminNote ? ` Admin note: "${req.adminNote}"` : " Please contact an administrator for details."
          }`,
      }),
  };
  writeList(NOTIFICATIONS_KEY, [...readList<UserNotification>(NOTIFICATIONS_KEY), notification]);
}

/** Keeps notice ids unique when several go out in the same millisecond */
let noticeSeq = 0;

/** Appends one notice per recipient */
export function notifyUsers(userIds: string[], notice: Omit<UserNotification, "id" | "userId" | "createdAt">) {
  const createdAt = new Date().toISOString();
  const added = [...new Set(userIds)].map((userId) => ({
    ...notice,
    id: Date.now() * 1000 + 500 + (noticeSeq++ % 500),
    userId,
    createdAt,
  }));
  if (added.length) writeList(NOTIFICATIONS_KEY, [...readList<UserNotification>(NOTIFICATIONS_KEY), ...added]);
}

/** Tells the awardee whether their award form was accepted */
function finishFormReview(req: AwardFormRequest) {
  const approved = req.status === "approved";
  notifyUsers([req.userId], {
    kind: approved ? "approved" : "rejected",
    title: approved ? "Award form approved" : "Award form not approved",
    body: approved
      ? `Your ${req.form.formName} form has been approved. Thank you!`
      : `Your ${req.form.formName} form was not approved.${req.adminNote ? ` Admin note: "${req.adminNote}"` : ""} Please open the form again to fix and resubmit it.`,
  });
}

/**
 * Admin only: approve or reject a pending request of any type.
 * - Profile: approval applies the change, and the user is notified either way
 * - Award form: the awardee is notified either way (a rejected form can be resubmitted)
 * - Hours: approved hours start counting toward the intern's requirements, and
 *   the admins' "waiting for approval" notice is updated
 */
async function reviewRequest(id: string, decision: ReviewDecision, note?: string): Promise<Result<PortalRequest | null>> {
  await delay(300);
  if (readSession()?.user.role !== "admin") return { data: null, error: fail("Only admins can review requests", 403) };

  const requests = readRequests();
  const req = requests.find((r) => r.id === id);
  if (!req || req.status !== "pending") return { data: null, error: fail("Request not found or already reviewed", 404) };

  const reviewed: PortalRequest = {
    ...req,
    status: decision,
    reviewedAt: new Date().toISOString(),
    adminNote: note?.trim() || undefined,
  };
  writeRequests(requests.map((r) => (r.id === id ? reviewed : r)));

  if (reviewed.type === "profile") finishProfileReview(reviewed);
  else if (reviewed.type === "form") finishFormReview(reviewed);
  else refreshHoursDigest(false);

  return { data: reviewed, error: null };
}

async function listNotifications(): Promise<Result<UserNotification[]>> {
  await delay(200);
  const me = readSession()?.user;

  return { data: me ? readList<UserNotification>(NOTIFICATIONS_KEY).filter((n) => n.userId === me.id) : [], error: null };
}

async function dismissNotification(id: number): Promise<Result<null>> {
  writeList(NOTIFICATIONS_KEY, readList<UserNotification>(NOTIFICATIONS_KEY).filter((n) => n.id !== id));
  return { data: null, error: null };
}

export const requestsApi = {
  submitProfileUpdate,
  listRequests,
  reviewRequest,
  listNotifications,
  dismissNotification,
};
