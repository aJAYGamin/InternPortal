import type { DirectoryPerson } from "../titles/types";
import type { AudienceTeam, TextSegment } from "./types";

/**
 * Web addresses (`https://…`, `http://…`, `www.…`) and email addresses.
 * `www.` must start a word so "awww.x" isn't a link.
 */
const LINK_PATTERN = /(https?:\/\/[^\s<>"]+|\bwww\.[^\s<>"]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/gi;

/** Punctuation that usually ends the sentence rather than the address: "see https://x.com." */
const TRAILING = /[.,;:!?'"*]+$/;

/** Drops trailing punctuation, and a closing ")" with no "(" in the address: "(see https://x.com)" */
function trimAddress(raw: string) {
  let text = raw;
  for (;;) {
    const trimmed = text.replace(TRAILING, "");
    const unbalanced = trimmed.endsWith(")") && (trimmed.match(/\(/g)?.length ?? 0) < (trimmed.match(/\)/g)?.length ?? 0);
    const next = unbalanced ? trimmed.slice(0, -1) : trimmed;
    if (next === text) return text;
    text = next;
  }
}

function toLink(text: string): TextSegment {
  if (/^https?:\/\//i.test(text)) return { kind: "link", text, href: text, external: true };
  if (/^www\./i.test(text)) return { kind: "link", text, href: `https://${text}`, external: true };
  return { kind: "link", text, href: `mailto:${text}`, external: false };
}

/** Splits text into plain parts and links, keeping every character in order */
export function linkify(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let last = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    const start = match.index;
    const address = trimAddress(match[0]);
    if (!address) continue;

    if (start > last) segments.push({ kind: "text", text: text.slice(last, start) });
    segments.push(toLink(address));
    last = start + address.length;
  }

  if (last < text.length) segments.push({ kind: "text", text: text.slice(last) });
  return segments;
}

/** Group id for people without a team (admins, accounts not given a title yet) */
export const NO_TEAM_ID = "no-team";

/**
 * Groups people into teams (titles) for the "Send to" list: teams by name, members by name,
 * and anyone without a team last under "No team".
 */
export function audienceTeams(people: Pick<DirectoryPerson, "id" | "name" | "titleId" | "titleName">[]): AudienceTeam[] {
  const byTeam = new Map<string, AudienceTeam>();
  for (const p of people) {
    const id = p.titleId ?? NO_TEAM_ID;
    const team = byTeam.get(id) ?? { id, name: p.titleId ? p.titleName : "No team", members: [] };
    team.members.push({ id: p.id, name: p.name });
    byTeam.set(id, team);
  }

  return [...byTeam.values()]
    .map((t) => ({ ...t, members: [...t.members].sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => Number(a.id === NO_TEAM_ID) - Number(b.id === NO_TEAM_ID) || a.name.localeCompare(b.name));
}

/** "A", "A and B", "A, B and C" */
function joinNames(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * Who a selection reaches, in words: "Everyone", "Intern-2027", "Intern-2027 and Sam Lee",
 * "Intern-2027 and 2 others", "3 people". A team is named only when all of it is chosen.
 */
export function audienceLabel(selected: Iterable<string>, teams: AudienceTeam[]): string {
  const chosen = new Set(selected);
  const everyone = teams.flatMap((t) => t.members);
  if (chosen.size === 0) return "No one";
  if (everyone.length > 0 && everyone.every((m) => chosen.has(m.id))) return "Everyone";

  const fullTeams = teams.filter((t) => t.id !== NO_TEAM_ID && t.members.length > 0 && t.members.every((m) => chosen.has(m.id)));
  const covered = new Set(fullTeams.flatMap((t) => t.members.map((m) => m.id)));
  const others = everyone.filter((m) => chosen.has(m.id) && !covered.has(m.id));

  if (fullTeams.length === 0) return others.length === 1 ? others[0].name : `${others.length} people`;
  const extra = others.length === 0 ? [] : [others.length === 1 ? others[0].name : `${others.length} others`];
  return joinNames([...fullTeams.map((t) => t.name), ...extra]);
}
