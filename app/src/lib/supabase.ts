import type { Session, AuthChangeEvent, AuthError, AuthListener, User } from "./supabase.types";
import type { MockUser, Profile, UserRole } from "../features/login/types";
import { MOCK_USERS } from "../features/login/mockData";
import { SEED_TITLES } from "../features/titles/mockData";
import type { Title } from "../features/titles/types";
import { TITLES_KEY, readList } from "./mockStore";

const STORAGE_KEY = "mock-supabase-session";
const USERS_KEY = "mock-supabase-users";

const listeners = new Set<AuthListener>();

export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY)
  }
  catch {

  }
}

// Users live in localStorage (seeded from MOCK_USERS) so accounts created on /admin
// survive reloads and are visible to other tabs — the admin page opens in its own tab.
export function readUsers(): MockUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    // Accounts saved before titles existed have no title or department yet
    if (raw) return (JSON.parse(raw) as MockUser[]).map((u) => ({ ...u, titleId: u.titleId ?? null, department: u.department ?? "" }));
  } catch {
    // fall through to the seed data
  }
  return MOCK_USERS;
}

export function writeUsers(users: MockUser[]): void {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // storage unavailable — changes are lost on reload
  }
}

function toPublicUser({ password: _password, ...user }: MockUser): User {
  return user;
}

function notify(event: AuthChangeEvent, session: Session | null): void {
  listeners.forEach(cb => cb(event, session));
}

type SignInResponse =
  { data: { user: User; session: Session }; error: null } |
  { data: { user: null, session: null }, error: AuthError }


const fail = (message: string, status: number): SignInResponse => ({
  data: { user: null, session: null },
  error: { message, status },
});

async function signInWithPassword({ email, password }: { email: string, password: string }): Promise<SignInResponse> {
  await delay(800)

  const match = readUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  if (!match || match.password !== password) return fail("Invalid login credentials", 400);
  if (!match.role) return fail("Account not activated", 403);

  const user = toPublicUser(match);

  const session: Session = {
    access_token: `mock-token-${crypto.randomUUID()}`,
    token_type: "bearer",
    expires_in: 3600,
    user
  }

  writeSession(session)
  notify("SIGNED_IN", session)

  return { data: { user, session }, error: null }
}

async function signOut(): Promise<{ error: AuthError | null }> {
  await delay(300);
  writeSession(null);
  notify("SIGNED_OUT", null);

  return { error: null }
}

async function getSession(): Promise<{ data: { session: Session | null }, error: null }> {
  return { data: { session: readSession() }, error: null };
}

async function getUser(): Promise<{ data: { user: User | null }; error: null }> {
  return { data: { user: readSession()?.user ?? null }, error: null };
}

const forbidden: AuthError = { message: "Only admins can manage users", status: 403 };
type UserResponse = { data: { user: User | null }; error: AuthError | null };

const isAdmin = () => readSession()?.user.role === "admin";

async function listUsers(): Promise<{ data: { users: User[] }; error: AuthError | null }> {
  await delay(300);

  if (!isAdmin()) return { data: { users: [] }, error: null };

  return { data: { users: readUsers().map(toPublicUser) }, error: null };
}

/** Admin-chosen account details; admins have neither a title nor a department */
type AccountAttrs = Partial<Pick<User, "role" | "profile" | "titleId" | "department" | "canScheduleEvents" | "canPostAnnouncements">>;

/** Why a role / title combination can't be saved, or null. Department is optional free text. */
function accountError(role: UserRole | null, titleId: string | null): string | null {
  if (role === null || role === "admin") return null;
  if (!titleId) return "Choose a title";
  if (!readList<Title>(TITLES_KEY, SEED_TITLES).some((t) => t.id === titleId)) return "That title doesn't exist";
  return null;
}

/**
 * Admin only. Every account except an admin needs a title (from the admin-managed list)
 * (department is optional); the account joins that title's group chat straight away.
 */
async function createUser({
  email,
  password,
  role,
  titleId = null,
  department = "",
}: {
  email: string;
  password: string;
  role: UserRole;
  titleId?: string | null;
  department?: string;
}): Promise<UserResponse> {
  await delay(300);
  if (!isAdmin()) return { data: { user: null }, error: forbidden };

  const users = readUsers();
  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return { data: { user: null }, error: { message: "A user with that email already exists", status: 422 } };
  }

  const invalid = accountError(role, titleId);
  if (invalid) return { data: { user: null }, error: { message: invalid, status: 400 } };

  const isAdminRole = role === "admin";
  const created: MockUser = {
    id: crypto.randomUUID(),
    email: email.trim(),
    password,
    role,
    profile: null,
    titleId: isAdminRole ? null : titleId,
    department: isAdminRole ? "" : department.trim(),
  };
  writeUsers([...users, created]);

  return { data: { user: toPublicUser(created) }, error: null };
}

/** Updates the signed-in user's own profile. Role is deliberately not editable here. */
async function updateUser({ profile }: { profile: Profile }): Promise<UserResponse> {
  await delay(300);

  const session = readSession();
  if (!session) return { data: { user: null }, error: { message: "Not signed in", status: 401 } };

  const users = readUsers();
  const target = users.find((u) => u.id === session.user.id);
  if (!target) return { data: { user: null }, error: { message: "User not found", status: 404 } };

  const updated: MockUser = { ...target, profile };
  writeUsers(users.map((u) => (u.id === updated.id ? updated : u)));

  const user = toPublicUser(updated);
  const newSession: Session = { ...session, user };
  writeSession(newSession);
  notify("USER_UPDATED", newSession);

  return { data: { user }, error: null };
}

async function updateUserById(id: string, attrs: AccountAttrs): Promise<UserResponse> {
  await delay(300);
  if (!isAdmin()) return { data: { user: null }, error: forbidden };

  const users = readUsers();
  const target = users.find((u) => u.id === id);
  if (!target) return { data: { user: null }, error: { message: "User not found", status: 404 } };

  const updated = { ...target, ...attrs, ...(attrs.department !== undefined && { department: attrs.department.trim() }) };
  // A title change must still leave a valid title for interns and NorthStar members
  if (attrs.titleId !== undefined) {
    const invalid = accountError(updated.role, updated.titleId);
    if (invalid) return { data: { user: null }, error: { message: invalid, status: 400 } };
  }
  writeUsers(users.map((u) => (u.id === id ? updated : u)));

  return { data: { user: toPublicUser(updated) }, error: null };
}

/** Re-reads the signed-in user from the store, e.g. after an admin approved their profile change */
async function refreshSession(): Promise<{ data: { session: Session | null }; error: null }> {
  const session = readSession();
  const stored = session && readUsers().find((u) => u.id === session.user.id);
  if (!session || !stored) return { data: { session }, error: null };

  const user = toPublicUser(stored);
  if (JSON.stringify(user) === JSON.stringify(session.user)) return { data: { session }, error: null };

  const newSession: Session = { ...session, user };
  writeSession(newSession);
  notify("USER_UPDATED", newSession);

  return { data: { session: newSession }, error: null };
}

export const supabase = {
  auth: {
    signInWithPassword,
    signOut,
    getSession,
    getUser,
    updateUser,
    refreshSession,
    onAuthStateChange(callback: AuthListener) {
      listeners.add(callback);

      return {
        data: {
          subscription: { unsubscribe: () => void listeners.delete(callback) }
        }
      }
    },
    admin: { listUsers, createUser, updateUserById }
  }
}

