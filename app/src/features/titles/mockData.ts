import type { GroupChat, Title } from "./types";

const SEED_DATE = "2026-09-01T09:00:00.000Z";

/** Titles used until an admin saves the list; demo accounts in `login/mockData` reference these ids */
export const SEED_TITLES: Title[] = [
  { id: "title-intern-2027", name: "Intern-2027", createdAt: SEED_DATE },
  { id: "title-ns-engineering", name: "NorthStar-Engineering", createdAt: SEED_DATE },
  { id: "title-ns-product", name: "NorthStar-Product", createdAt: SEED_DATE },
  // Scholarship winners: the award lives on the title, so winners share a team page, group chat and award form
  { id: "title-soc-2026", name: "SOC-Scholarship-2026", createdAt: SEED_DATE },
];

/** One group chat per seeded title, matching what creating a title does */
export const SEED_GROUP_CHATS: GroupChat[] = SEED_TITLES.map((t) => ({
  id: `chat-${t.id}`,
  titleId: t.id,
  createdAt: t.createdAt,
}));

/** Longest title name */
export const MAX_TITLE_LENGTH = 60;
