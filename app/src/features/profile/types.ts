/** The three tabs of the profile form */
export type ProfileTab = "basic" | "background" | "payment";

/**
 * A start / end pair from `<input type="month">` ("YYYY-MM").
 * An empty `end` means the entry is still ongoing ("Present").
 */
export interface Duration {
  start: string;
  end: string;
}

export interface Education extends Duration {
  id: string;
  school: string;
  degree: string;
}

export interface Certificate {
  id: string;
  title: string;
}

export interface Job extends Duration {
  id: string;
  title: string;
  company: string;
  duties: string;
}

export type PaymentMethod = "zelle" | "bank";
export type BankAccountType = "checking" | "savings";

/** How the user wants to be paid: Zelle (tag and / or phone) or a bank account */
export type PaymentInfo =
  | { method: "zelle"; zelleTag: string; zellePhone: string }
  | {
      method: "bank";
      bankName: string;
      accountHolder: string;
      routingNumber: string;
      accountNumber: string;
      accountType: BankAccountType;
    };

/**
 * Editable payment fields while the form is open. Every field is kept so switching
 * between Zelle and bank doesn't wipe what was typed; only the chosen method is saved.
 * `method: ""` means no payment info.
 */
export interface PaymentDraft {
  method: PaymentMethod | "";
  zelleTag: string;
  zellePhone: string;
  bankName: string;
  accountHolder: string;
  routingNumber: string;
  accountNumber: string;
  accountType: BankAccountType;
}

/** Everything the profile form edits (Profile fields with the payment draft instead of PaymentInfo) */
export interface ProfileDraft {
  name: string;
  preferredName: string;
  phone: string;
  skills: string[];
  languages: string[];
  education: Education[];
  certificates: Certificate[];
  jobs: Job[];
  payment: PaymentDraft;
}

/** Background sections whose entries are added and edited one at a time */
export type EntrySection = "education" | "certificates" | "jobs";

/** Form-level error keys; each one belongs to a tab (see `ERROR_TAB` in utils) */
export type ProfileErrorKey =
  | "name"
  | "phone"
  | "education"
  | "certificates"
  | "jobs"
  | "zelle"
  | "bankName"
  | "accountHolder"
  | "routingNumber"
  | "accountNumber"
  | "form";

export type ProfileErrors = Partial<Record<ProfileErrorKey, string>>;

/** Changes one part of the draft and clears the errors listed in `clears` */
export type UpdateDraft = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K], clears?: ProfileErrorKey | ProfileErrorKey[]) => void;
