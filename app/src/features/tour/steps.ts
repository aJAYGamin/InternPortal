import type { UserRole } from "../login/types";
import type { TourContext, TourStep } from "./types";

/**
 * The walkthrough's copy. Dashboard cards come first, in the order they sit on the
 * page, then every sidebar tab the user has. Wording changes with the role where the
 * page does something different for them.
 */

/** `data-tour` value for a sidebar tab, e.g. "nav:/messages" */
export const navTarget = (to: string) => `nav:${to}`;

type Describe = (ctx: TourContext) => string;

const isAdmin = (ctx: TourContext) => ctx.role === "admin";

/** Dashboard cards, top to bottom (one column on phones; the same order on wide screens) */
const DASHBOARD_CARDS: { target: string; title: string; describe: Describe }[] = [
  {
    target: "quick-links",
    title: "Quick links",
    describe: () => "Shortcuts to the sites you use most. Add your own with Add quick link, and hover one to remove it.",
  },
  {
    target: "announcements",
    title: "Announcements",
    describe: (ctx) =>
      ctx.canPostAnnouncements
        ? "News for the program. Open one to read it, or use + Post to write your own and choose who gets it: everyone, a team or chosen people."
        : "News from the program team. Open one to read it, and dismiss it once you're done.",
  },
  {
    target: "todo",
    title: "Team To-Do",
    describe: () => "Your team's shared to-dos. Filter the list, tick off what's done, and add a task for yourself or delegate it to someone.",
  },
  {
    target: "priority-tasks",
    title: "Priority tasks",
    describe: (ctx) =>
      isAdmin(ctx)
        ? "Urgent tasks given to you. You hand them out to others from Priority Tasks in the Admin menu."
        : "Urgent tasks from an admin. Open one for its details and link. It stays here until it's closed.",
  },
  {
    target: "availability",
    title: "Availability",
    describe: () => "The hours you can work today and the next few days. Edit takes you to My Availability to change them.",
  },
  {
    target: "calendar",
    title: "Calendar",
    describe: () => "Events and meetings by month. Pick a day to see what's on, or add an event with + Add event.",
  },
  {
    target: "quick-docs",
    title: "Quick Docs",
    describe: () => "Documents the team uses often, a click away. Add one so everyone can find it.",
  },
];

/** What each sidebar tab is for; a tab without an entry is left out of the tour */
const PAGE_DESCRIPTIONS: Record<string, Describe> = {
  "/": () => "Your home page, with everything on this tour so far. Come back to it any time.",
  "/messages": () => "Chat one-to-one with your friends, or with everyone who shares your title. The number shows messages you haven't seen.",
  "/hours": () => "Log the hours you work each day. An admin approves them, and you can see how you're doing against your weekly target.",
  "/schedule": () => "When your team is available, and the events and meetings coming up. Set your own hours under My Availability.",
  "/organization": (ctx) =>
    isAdmin(ctx) ? "Pick a title to see everyone who holds it." : "Everyone who shares your title, and your team's group chat.",
  "/history": (ctx) =>
    isAdmin(ctx)
      ? "Profile updates, hour logs and award forms from everyone. Review each one and approve or reject it."
      : "Your profile updates, hour logs and award forms, and whether each one was approved.",
  "/tickets": (ctx) => {
    const lead = "Having a technical issue? Send a ticket and the whole digital team is told.";
    if (ctx.role === "admin" || ctx.role === "intern_leader") return `${lead} You can also hand tickets to interns.`;
    if (ctx.role === "intern") return `${lead} You can also claim a ticket and mark it resolved.`;
    return `${lead} The number shows tickets still open.`;
  },
  "/admin": () => "Create accounts, and manage everyone's role, title and permissions.",
  "/priority-tasks": () => "Give someone an urgent task. It sits at the top of their dashboard until you close or dismiss it.",
  "/org-config": () => "Manage the titles that group users. Everyone with the same title shares a team page and a group chat.",
  "/forms-config": () => "Build award forms for people with chosen titles. What they send in goes to Request History for review.",
  "/hours-config": () => "Set the internship dates, and how many hours interns and NorthStar members log each week and in total.",
};

/** Every step of the walkthrough for this user (the welcome card isn't one of them) */
export function tourSteps(ctx: TourContext): TourStep[] {
  const cards: TourStep[] = DASHBOARD_CARDS.map((c) => ({
    target: c.target,
    title: c.title,
    description: c.describe(ctx),
    placement: "below",
  }));

  const tabs: TourStep[] = ctx.pages.flatMap((page) => {
    const describe = PAGE_DESCRIPTIONS[page.to];
    return describe ? [{ target: navTarget(page.to), title: page.label, description: describe(ctx), placement: "side" as const }] : [];
  });

  return [...cards, ...tabs];
}

/** The welcome card's text under "Thanks for joining" */
export function welcomeText(role: UserRole | null): string {
  const pages = role === "admin" ? "then each page in the menu, including your admin pages" : "then each page in the menu";
  return `We're excited to have you with us. This quick tour shows you around the portal: the cards on your dashboard first, ${pages}. It takes about a minute.`;
}
