import type { FriendInvitation, Worker } from "./types";

/**
 * Company directory until a real one exists. Ids match `dms/mockData` DM_USERS
 * where the person is already in Direct Messages, so accepting reuses that chat.
 * Portal accounts with a completed profile are added to this list by `friendsApi`.
 * The two Alex Nguyens show why the email is listed under each name.
 */
export const MOCK_WORKERS: Worker[] = [
  { id: "priya", name: "Priya K.", email: "priya.k@portal.com", title: "Senior Software Engineer" },
  { id: "maya", name: "Maya R.", email: "maya.r@portal.com", title: "Software Engineering Intern" },
  { id: "dev", name: "Dev S.", email: "dev.s@portal.com", title: "Software Engineering Intern" },
  { id: "chris", name: "Chris T.", email: "chris.t@portal.com", title: "Product Designer" },
  { id: "fatima", name: "Fatima A.", email: "fatima.a@portal.com", title: "Product Manager" },
  { id: "alex-design", name: "Alex Nguyen", email: "alex.nguyen@portal.com", title: "UX Designer" },
  { id: "alex-data", name: "Alex Nguyen", email: "a.nguyen.data@portal.com", title: "Data Analyst Intern" },
  { id: "sam", name: "Sam Rivera", email: "sam.rivera@portal.com", title: "Marketing Intern" },
  { id: "lina", name: "Lina Park", email: "lina.park@portal.com", title: "HR Coordinator" },
];

/** Demo accounts from `login/mockData` that start with friend invitations waiting */
const DEMO_RECIPIENTS: Worker[] = [
  { id: "8f1c2a4e-0002", name: "Admin User", email: "admin@portal.com" },
  { id: "8f1c2a4e-0003", name: "maya@portal.com", email: "maya@portal.com" },
  { id: "8f1c2a4e-0004", name: "priya@portal.com", email: "priya@portal.com" },
];

const HOUR_MS = 60 * 60 * 1000;
const [alex, sam] = [MOCK_WORKERS[5], MOCK_WORKERS[7]];

/** Used until the first invitation is saved */
export const INITIAL_INVITATIONS: FriendInvitation[] = DEMO_RECIPIENTS.flatMap((to, i) => [
  {
    id: `seed-invite-alex-${i}`,
    from: alex,
    to,
    message: "Hi, I'm Alex from the design team. Want to connect?",
    status: "pending" as const,
    createdAt: new Date(Date.now() - 3 * HOUR_MS).toISOString(),
  },
  {
    id: `seed-invite-sam-${i}`,
    from: sam,
    to,
    status: "pending" as const,
    createdAt: new Date(Date.now() - 26 * HOUR_MS).toISOString(),
  },
]);

/** Longest optional note on an invitation */
export const MAX_INVITE_MESSAGE = 300;
