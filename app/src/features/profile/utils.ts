import type { Profile } from "../login/types";
import type {
  Certificate,
  Duration,
  Education,
  EntrySection,
  Job,
  PaymentDraft,
  PaymentInfo,
  ProfileDraft,
  ProfileErrorKey,
  ProfileErrors,
  ProfileTab,
} from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-09" → "Sep 2024"; anything else is returned as is */
export function formatMonth(value: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;

  return `${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
}

/** "Sep 2022 – Present", "Sep 2022 – May 2026", or "" when there is no start */
export function formatDuration({ start, end }: Duration) {
  if (!start) return "";

  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** Only the last 4 digits stay readable: "••••6789" */
export function maskDigits(value: string) {
  const digits = digitsOnly(value);
  if (!digits) return "";

  return `••••${digits.slice(-4)}`;
}

/** Adds `value` unless it is blank or already in the list (case doesn't matter) */
export function addUnique(list: string[], value: string) {
  const clean = value.trim().replace(/\s+/g, " ");
  if (!clean || list.some((item) => item.toLowerCase() === clean.toLowerCase())) return list;

  return [...list, clean];
}

/* ---------- One-line summaries (Request History shows old → new with these) ---------- */

const withDuration = (text: string, d: Duration) => {
  const when = formatDuration(d);
  return when ? `${text} (${when})` : text;
};

export const educationSummary = (list: Education[] = []) =>
  list.map((e) => withDuration([e.degree, e.school].filter(Boolean).join(", "), e)).join("; ");

export const certificateSummary = (list: Certificate[] = []) => list.map((c) => c.title).join("; ");

export const jobSummary = (list: Job[] = []) => list.map((j) => withDuration(`${j.title} at ${j.company}`, j)).join("; ");

/** Never shows a full account or routing number */
export function paymentSummary(payment?: PaymentInfo) {
  if (!payment) return "";
  if (payment.method === "zelle") return `Zelle: ${[payment.zelleTag, payment.zellePhone].filter(Boolean).join(" · ")}`;

  return `Bank: ${payment.bankName} ${payment.accountType} ${maskDigits(payment.accountNumber)} (routing ${maskDigits(payment.routingNumber)})`;
}

/* ---------- Draft <-> Profile ---------- */

const EMPTY_PAYMENT: PaymentDraft = {
  method: "",
  zelleTag: "",
  zellePhone: "",
  bankName: "",
  accountHolder: "",
  routingNumber: "",
  accountNumber: "",
  accountType: "checking",
};

/** Form state for a saved profile, or a blank one on first login */
export function toDraft(profile: Profile | null): ProfileDraft {
  return {
    name: profile?.name ?? "",
    preferredName: profile?.preferredName ?? "",
    phone: profile?.phone ?? "",
    skills: profile?.skills ?? [],
    languages: profile?.languages ?? [],
    education: profile?.education ?? [],
    certificates: profile?.certificates ?? [],
    jobs: profile?.jobs ?? [],
    payment: { ...EMPTY_PAYMENT, ...profile?.payment },
  };
}

/** Every text field of an entry, trimmed */
export const trimEntry = <T extends object>(entry: T): T =>
  Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as T;

const endsBeforeStart = (d: Duration) => !!d.start && !!d.end && d.end < d.start;

/* ---------- Checks run by an entry's Add / Update button (null = OK) ---------- */

export function educationError(e: Education) {
  if (!e.school.trim()) return "School is required";
  if (endsBeforeStart(e)) return "The end date is before the start date";
  return null;
}

export const certificateError = (c: Certificate) => (c.title.trim() ? null : "Title is required");

export function jobError(j: Job) {
  if (!j.title.trim() || !j.company.trim()) return "Job title and company are required";
  if (endsBeforeStart(j)) return "The end date is before the start date";
  return null;
}

function toPayment(p: PaymentDraft): PaymentInfo | undefined {
  if (p.method === "zelle") return { method: "zelle", zelleTag: p.zelleTag.trim(), zellePhone: p.zellePhone.trim() };
  if (p.method === "bank") {
    return {
      method: "bank",
      bankName: p.bankName.trim(),
      accountHolder: p.accountHolder.trim(),
      routingNumber: digitsOnly(p.routingNumber),
      accountNumber: digitsOnly(p.accountNumber),
      accountType: p.accountType,
    };
  }

  return undefined;
}

/**
 * The profile to save: trimmed, only the chosen payment method kept. Education, certificate
 * and job entries were already checked and trimmed by their Add / Update button.
 */
export function draftToProfile(d: ProfileDraft): Profile {
  const name = d.name.trim();
  const payment = toPayment(d.payment);

  return {
    name,
    preferredName: d.preferredName.trim() || name.split(" ")[0],
    phone: d.phone.trim(),
    skills: d.skills,
    languages: d.languages,
    education: d.education,
    certificates: d.certificates,
    jobs: d.jobs,
    ...(payment && { payment }),
  };
}

const OPEN_ENTRY_ERROR = "Click Add or Update to keep this entry, or Cancel to discard it";

/**
 * Every rule the form checks before saving; empty when the draft can be saved.
 * `openSections` are the entry sections with an entry still being edited.
 */
export function validateDraft(d: ProfileDraft, openSections: EntrySection[] = []): ProfileErrors {
  const errors: ProfileErrors = {};

  if (!d.name.trim()) errors.name = "Full name is required";
  if (!d.phone.trim()) errors.phone = "Phone number is required";
  for (const section of openSections) errors[section] = OPEN_ENTRY_ERROR;

  const p = d.payment;
  if (p.method === "zelle") {
    const phoneDigits = digitsOnly(p.zellePhone);
    if (!p.zelleTag.trim() && !phoneDigits) errors.zelle = "Enter your Zelle tag or the phone number linked to Zelle";
    else if (phoneDigits && (phoneDigits.length < 10 || phoneDigits.length > 11)) errors.zelle = "Enter a 10-digit phone number";
  }
  if (p.method === "bank") {
    if (!p.bankName.trim()) errors.bankName = "Bank name is required";
    if (!p.accountHolder.trim()) errors.accountHolder = "Account holder name is required";
    if (digitsOnly(p.routingNumber).length !== 9) errors.routingNumber = "Routing number must be 9 digits";
    const account = digitsOnly(p.accountNumber).length;
    if (account < 4 || account > 17) errors.accountNumber = "Account number must be 4 to 17 digits";
  }

  return errors;
}

/** Which tab shows each error, so saving can jump to the first problem */
export const ERROR_TAB: Record<ProfileErrorKey, ProfileTab | null> = {
  name: "basic",
  phone: "basic",
  education: "background",
  certificates: "background",
  jobs: "background",
  zelle: "payment",
  bankName: "payment",
  accountHolder: "payment",
  routingNumber: "payment",
  accountNumber: "payment",
  form: null,
};

/** Profile tabs, left to right */
export const PROFILE_TABS: { id: ProfileTab; label: string }[] = [
  { id: "basic", label: "Basic Info" },
  { id: "background", label: "Background" },
  { id: "payment", label: "Payment" },
];

export const tabId = (tab: ProfileTab) => `profile-tab-${tab}`;
export const panelId = (tab: ProfileTab) => `profile-panel-${tab}`;

/** The first tab (left to right) that has an error, or null */
export function firstErrorTab(errors: ProfileErrors): ProfileTab | null {
  const tabs = (Object.keys(errors) as ProfileErrorKey[]).filter((k) => errors[k]).map((k) => ERROR_TAB[k]);

  return PROFILE_TABS.find((t) => tabs.includes(t.id))?.id ?? null;
}
