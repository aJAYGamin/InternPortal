import type { Profile, UserRole } from "../features/login/types";

export interface User {
  id: string;
  email: string;
  role: UserRole | null;
  profile: Profile | null;
  /** Admin-chosen title (the key that groups users); null for admins and until assigned */
  titleId: string | null;
  /** Optional free-text extra information next to the title, set by an admin ("" when not set) */
  department: string;
  /** Set by an admin: this user may add events and meetings on the Schedule page (admins always can) */
  canScheduleEvents?: boolean;
  /** Set by an admin: this user may post announcements and choose who sees them (admins always can) */
  canPostAnnouncements?: boolean;
}

export interface Session {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: User;
}

export interface AuthError {
  message: string;
  status: number;
}

export type AuthChangeEvent = "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED";

export type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;
