import type { Doc } from "../quickDocs/types";
import type { Ticket } from "../tickets/types";
import type { DirectoryPerson } from "../titles/types";
import type { SearchGroup, SearchItem, SearchPage, SearchResultGroup } from "./types";

/** Groups in the order they're listed */
export const SEARCH_GROUPS: SearchGroup[] = ["Pages", "People", "Tickets", "Documents"];

/** Results shown per group */
export const MAX_PER_GROUP = 5;

export function pageItems(pages: SearchPage[]): SearchItem[] {
  return pages.map((p) => ({
    id: `page-${p.to}`,
    group: "Pages",
    title: p.label,
    detail: "Go to page",
    icon: p.icon,
    keywords: "",
    action: { kind: "go", to: p.to },
  }));
}

/**
 * People open their profile on Organization/Team when you're allowed to see it
 * (admins also need the title picked), otherwise a direct message.
 */
export function personItems(people: DirectoryPerson[], isAdmin: boolean): SearchItem[] {
  return people.map((p) => {
    const query = new URLSearchParams(isAdmin && p.titleId ? { title: p.titleId, profile: p.id } : { profile: p.id });
    return {
      id: `person-${p.id}`,
      group: "People",
      title: p.name,
      detail: `${p.titleName || (p.role === "admin" ? "Admin" : "No title")} · ${p.canViewProfile ? "View profile" : "Message"}`,
      icon: "person",
      keywords: `${p.email} ${p.titleName}`,
      action: p.canViewProfile ? { kind: "go", to: `/organization?${query}` } : { kind: "message", userId: p.id, name: p.name },
    };
  });
}

export function ticketItems(tickets: Ticket[]): SearchItem[] {
  return tickets.map((t) => ({
    id: `ticket-${t.id}`,
    group: "Tickets",
    title: t.title,
    detail: `${t.status === "open" ? "Open" : "Resolved"} · ${t.category} · ${t.authorName}`,
    icon: "tickets",
    keywords: `${t.description} ${t.assigneeName ?? ""}`,
    action: { kind: "go", to: `/tickets?ticket=${encodeURIComponent(t.id)}` },
  }));
}

export function docItems(docs: Doc[]): SearchItem[] {
  return docs.map((d) => ({
    id: `doc-${d.id}`,
    group: "Documents",
    title: d.title,
    detail: `${d.type} · opens in a new tab`,
    icon: "doc",
    keywords: d.url,
    action: { kind: "open", url: d.url },
  }));
}

/**
 * How well an item matches: every word typed must appear in its title, detail or
 * keywords. Lower is better: title starts with the query, then a word in the title
 * starts with it, then anywhere. null = no match.
 */
export function matchRank(item: SearchItem, query: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const title = item.title.toLowerCase();
  const haystack = `${title} ${item.detail} ${item.keywords}`.toLowerCase();
  if (!q.split(/\s+/).every((word) => haystack.includes(word))) return null;

  if (title.startsWith(q)) return 0;
  if (title.split(/[\s/-]+/).some((w) => w.startsWith(q))) return 1;
  return title.includes(q) ? 2 : 3;
}

/** Matching items, best first, grouped (empty groups left out) */
export function searchItems(items: SearchItem[], query: string, perGroup = MAX_PER_GROUP): SearchResultGroup[] {
  const ranked = items
    .map((item) => ({ item, rank: matchRank(item, query) }))
    .filter((r): r is { item: SearchItem; rank: number } => r.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.item.title.localeCompare(b.item.title));

  return SEARCH_GROUPS.map((group) => ({
    group,
    items: ranked.filter((r) => r.item.group === group).slice(0, perGroup).map((r) => r.item),
  })).filter((g) => g.items.length > 0);
}
