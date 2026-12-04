import { SOC_FORM_ID } from "../forms/mockData";
import type { InternalPage, PriorityTask } from "./types";

/** Portal pages a priority task can link to (award forms are added from the form list) */
export const INTERNAL_PAGES: InternalPage[] = [
  { path: "/hours", label: "Hours Log" },
  { path: "/schedule", label: "Schedule" },
  { path: "/profile", label: "My Profile" },
  { path: "/tickets", label: "Tickets" },
  { path: "/messages", label: "Direct Messages" },
  { path: "/organization", label: "Organization/Team" },
  { path: "/history", label: "Request History" },
];

/** Most priority tasks shown per page on the admin tab */
export const PRIORITY_PAGE_SIZE = 5;

export const MAX_PRIORITY_TITLE = 120;
export const MAX_PRIORITY_DESCRIPTION = 2000;

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS).toISOString();

/** Used until an admin saves a change; user ids are the demo accounts in `login/mockData` */
export const SEED_PRIORITY_TASKS: PriorityTask[] = [
  {
    id: "seed-priority-award",
    title: "Complete your 2026 Still Our Children award form",
    description: "Congratulations on your award! Fill in and sign the acceptance form so we can send your scholarship.",
    link: { kind: "internal", target: `/forms/${SOC_FORM_ID}` },
    userId: "8f1c2a4e-0012",
    userName: "Taylor Brooks",
    userEmail: "taylor@portal.com",
    status: "in_progress",
    createdAt: daysAgo(1),
    createdByName: "Admin User",
  },
  {
    id: "seed-priority-handbook",
    title: "Sign the intern handbook acknowledgement",
    description: "Read the handbook and confirm you've read it in the Google Form.",
    link: { kind: "external", target: "https://forms.google.com/" },
    userId: "8f1c2a4e-0006",
    userName: "Alex Kim",
    userEmail: "alex.kim@portal.com",
    status: "in_progress",
    createdAt: daysAgo(2),
    createdByName: "Admin User",
  },
  {
    id: "seed-priority-hours",
    title: "Log your hours for this week",
    link: { kind: "internal", target: "/hours" },
    userId: "8f1c2a4e-0006",
    userName: "Alex Kim",
    userEmail: "alex.kim@portal.com",
    status: "in_progress",
    createdAt: daysAgo(1),
    createdByName: "Admin User",
  },
  {
    id: "seed-priority-profile",
    title: "Complete your profile",
    link: { kind: "internal", target: "/profile" },
    userId: "8f1c2a4e-0007",
    userName: "Sam Lee",
    userEmail: "sam.lee@portal.com",
    status: "closed",
    createdAt: daysAgo(9),
    createdByName: "Admin User",
    closedAt: daysAgo(7),
    closedByName: "Admin User",
  },
];
