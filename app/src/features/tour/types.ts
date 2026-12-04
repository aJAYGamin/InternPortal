import type { UserRole } from "../login/types";

/** One card of the walkthrough after the welcome card */
export interface TourStep {
  /** Matches the `data-tour` attribute of the widget or sidebar tab it points at */
  target: string;
  title: string;
  description: string;
  /** Sidebar tabs get their card to the right; dashboard widgets below or above */
  placement: "side" | "below";
}

/** A sidebar tab the tour walks through, in sidebar order */
export interface TourPage {
  to: string;
  label: string;
}

/** What the steps depend on: who the user is and which tabs their sidebar shows */
export interface TourContext {
  role: UserRole | null;
  /** Admins, and people an admin lets post, get the "+ Post" wording on Announcements */
  canPostAnnouncements: boolean;
  pages: TourPage[];
}

/** A rectangle on screen, in viewport pixels */
export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Viewport or card size in pixels */
export interface Size {
  width: number;
  height: number;
}

/** The walkthrough's state and actions, from `useTour` */
export interface TourStore {
  open: boolean;
  /** 0 is the welcome card; 1 to `steps.length` are the steps */
  index: number;
  steps: TourStep[];
  /** The step on screen, or null on the welcome card */
  step: TourStep | null;
  /** First name for the welcome card */
  firstName: string;
  role: UserRole | null;
  start: () => void;
  next: () => void;
  back: () => void;
  end: () => void;
}
