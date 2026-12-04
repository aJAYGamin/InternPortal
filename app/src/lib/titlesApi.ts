import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import { MAX_TITLE_LENGTH, SEED_GROUP_CHATS, SEED_TITLES } from "../features/titles/mockData";
import type { DirectoryPerson, GroupChat, MemberProfile, MyGroupChat, MyTeam, Title, TitleMember, TitleWithCount } from "../features/titles/types";
import { GROUP_CHATS_KEY, TITLES_KEY, readList, writeList } from "./mockStore";
import { delay, readSession, readUsers } from "./supabase";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });
const isAdmin = () => readSession()?.user.role === "admin";
const memberName = (u: MockUser) => u.profile?.name || u.email;

export const readTitles = () => readList<Title>(TITLES_KEY, SEED_TITLES);
const readChats = () => readList<GroupChat>(GROUP_CHATS_KEY, SEED_GROUP_CHATS);

/** Name of a title id, or "" when there is none */
export function titleName(titleId: string | null | undefined) {
  return (titleId && readTitles().find((t) => t.id === titleId)?.name) || "";
}

/** Everyone grouped under a title (admins never are) */
const membersOf = (titleId: string) => readUsers().filter((u) => u.titleId === titleId && u.role !== null && u.role !== "admin");

/** A title member as the Organization/Team page lists them */
const toMember = (u: MockUser, meId: string): TitleMember => ({
  id: u.id,
  name: memberName(u),
  email: u.email,
  role: u.role ?? "intern",
  department: u.department,
  hasProfile: !!u.profile,
  isMe: u.id === meId,
});

/** You first, then by name */
const byMeThenName = (a: TitleMember, b: TitleMember) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name);

/** Trimmed name, or why it can't be used (`exceptId` = the title being renamed) */
function checkName(raw: string, exceptId?: string): { name: string } | { error: AuthError } {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { error: fail("Enter a title name", 400) };
  if (name.length > MAX_TITLE_LENGTH) return { error: fail(`Keep the title under ${MAX_TITLE_LENGTH} characters`, 400) };

  const taken = readTitles().some((t) => t.id !== exceptId && t.name.toLowerCase() === name.toLowerCase());
  if (taken) return { error: fail(`"${name}" already exists`, 409) };
  return { name };
}

/** Every title, sorted by name, with how many accounts hold it */
async function listTitles(): Promise<Result<TitleWithCount[]>> {
  await delay(150);
  if (!readSession()) return { data: [], error: fail("Not signed in", 401) };

  const users = readUsers();
  const titles = readTitles()
    .map((t) => ({ ...t, memberCount: users.filter((u) => u.titleId === t.id && u.role !== "admin").length }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { data: titles, error: null };
}

/** Admin only: adds a title and, with it, the title's group chat */
async function createTitle(rawName: string): Promise<Result<TitleWithCount | null>> {
  await delay(300);
  if (!isAdmin()) return { data: null, error: fail("Only admins can manage titles", 403) };

  const checked = checkName(rawName);
  if ("error" in checked) return { data: null, error: checked.error };

  const now = new Date().toISOString();
  const title: Title = { id: `title-${crypto.randomUUID()}`, name: checked.name, createdAt: now };
  writeList(TITLES_KEY, [...readTitles(), title]);
  writeList(GROUP_CHATS_KEY, [...readChats(), { id: `chat-${title.id}`, titleId: title.id, createdAt: now }]);

  return { data: { ...title, memberCount: 0 }, error: null };
}

/** Admin only: renames a title; its members and group chat follow because they use the id */
async function renameTitle(id: string, rawName: string): Promise<Result<Title | null>> {
  await delay(300);
  if (!isAdmin()) return { data: null, error: fail("Only admins can manage titles", 403) };

  const titles = readTitles();
  const title = titles.find((t) => t.id === id);
  if (!title) return { data: null, error: fail("Title not found", 404) };

  const checked = checkName(rawName, id);
  if ("error" in checked) return { data: null, error: checked.error };

  const renamed = { ...title, name: checked.name };
  writeList(TITLES_KEY, titles.map((t) => (t.id === id ? renamed : t)));
  return { data: renamed, error: null };
}

/** The signed-in user's title, department, group chat and everyone sharing the title */
async function getMyTeam(): Promise<Result<MyTeam>> {
  await delay(200);

  const session = readSession();
  const me = session && readUsers().find((u) => u.id === session.user.id);
  const empty: MyTeam = { title: null, department: me?.department ?? "", chatId: null, members: [] };
  if (!me) return { data: empty, error: fail("Not signed in", 401) };

  const title = me.role !== "admin" && me.titleId ? readTitles().find((t) => t.id === me.titleId) : undefined;
  if (!title) return { data: empty, error: null };

  const members = membersOf(title.id)
    .map((u) => toMember(u, me.id))
    .sort(byMeThenName);

  const chatId = readChats().find((c) => c.titleId === title.id)?.id ?? null;
  return { data: { title, department: me.department, chatId, members }, error: null };
}

/**
 * Admin only: everyone with the given title, for the Organization/Team page's title picker.
 * Admins aren't in title group chats, so there's no chat id.
 */
async function getTeam(titleId: string): Promise<Result<MyTeam>> {
  await delay(200);

  const session = readSession();
  const empty: MyTeam = { title: null, department: "", chatId: null, members: [] };
  if (session?.user.role !== "admin") return { data: empty, error: fail("Only admins can browse every title", 403) };

  const title = readTitles().find((t) => t.id === titleId);
  if (!title) return { data: empty, error: fail("Title not found", 404) };

  const members = membersOf(title.id)
    .map((u) => toMember(u, session.user.id))
    .sort(byMeThenName);
  return { data: { title, department: "", chatId: null, members }, error: null };
}

/**
 * Someone's profile as the Organization/Team page shows it (never their payment details).
 * Admins can view anyone with a title; everyone else only people who share their title.
 */
async function getMemberProfile(userId: string): Promise<Result<MemberProfile | null>> {
  await delay(200);

  const session = readSession();
  const users = readUsers();
  const me = session && users.find((u) => u.id === session.user.id);
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const user = users.find((u) => u.id === userId);
  const isMember = !!user?.titleId && user.role !== null && user.role !== "admin";
  if (!user || !isMember) return { data: null, error: fail("Profile not found", 404) };

  const sameTitle = me.role !== "admin" && me.titleId === user.titleId;
  if (me.role !== "admin" && !sameTitle) return { data: null, error: fail("You can only view profiles on your own team", 403) };

  const p = user.profile;
  return {
    data: {
      ...toMember(user, me.id),
      preferredName: p?.preferredName ?? "",
      phone: p?.phone ?? "",
      titleName: titleName(user.titleId),
      skills: p?.skills ?? [],
      languages: p?.languages ?? [],
      education: p?.education ?? [],
      certificates: p?.certificates ?? [],
      jobs: p?.jobs ?? [],
    },
    error: null,
  };
}

/**
 * Everyone you can find in the top-bar search (activated accounts, not you), by name.
 * Says whether you may open their profile (see `getMemberProfile`); otherwise you can message them.
 */
async function listPeople(): Promise<Result<DirectoryPerson[]>> {
  await delay(120);

  const session = readSession();
  const users = readUsers();
  const me = session && users.find((u) => u.id === session.user.id);
  if (!me) return { data: [], error: fail("Not signed in", 401) };

  const people = users
    .filter((u) => u.id !== me.id && u.role !== null)
    .map((u): DirectoryPerson => {
      const hasTitle = !!u.titleId && u.role !== "admin";
      return {
        id: u.id,
        name: memberName(u),
        email: u.email,
        role: u.role ?? "intern",
        titleId: hasTitle ? u.titleId : null,
        titleName: hasTitle ? titleName(u.titleId) : "",
        canViewProfile: hasTitle && (me.role === "admin" || me.titleId === u.titleId),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return { data: people, error: null };
}

/**
 * Group chats the signed-in user belongs to: the one for their title. Membership
 * comes from the title, so a new account is in it as soon as it's created —
 * whether or not the profile has been filled in yet.
 */
async function listMyGroupChats(): Promise<Result<MyGroupChat[]>> {
  await delay(200);

  const session = readSession();
  const me = session && readUsers().find((u) => u.id === session.user.id);
  if (!me) return { data: [], error: fail("Not signed in", 401) };
  if (me.role === "admin" || !me.titleId) return { data: [], error: null };

  const title = readTitles().find((t) => t.id === me.titleId);
  const chat = readChats().find((c) => c.titleId === me.titleId);
  if (!title || !chat) return { data: [], error: null };

  const members = membersOf(title.id).map((u) => ({ id: u.id, name: memberName(u) }));
  return { data: [{ id: chat.id, name: title.name, createdAt: chat.createdAt, members }], error: null };
}

export const titlesApi = { listTitles, createTitle, renameTitle, getMyTeam, getTeam, getMemberProfile, listPeople, listMyGroupChats };
