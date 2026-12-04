import { Link } from "react-router";
import { cn } from "@lib/cn";
import { INTERNAL_PAGES } from "../mockData";
import type { PriorityLink } from "../types";
import { linkLabel } from "../utils";

const PAGE_LABELS = Object.fromEntries(INTERNAL_PAGES.map((p) => [p.path, p.label]));

/** A priority task's link: a portal page opens in place, an outside URL in a new tab */
export default function PriorityLinkButton({ link, className }: { link: PriorityLink; className?: string }) {
  const label = linkLabel(link, PAGE_LABELS);
  const classes = cn("inline-block rounded-md px-3 py-1 text-xs font-bold", className);

  return link.kind === "internal" ? (
    <Link to={link.target} className={classes}>
      {label}
    </Link>
  ) : (
    <a href={link.target} target="_blank" rel="noopener noreferrer" className={classes}>
      {label}
    </a>
  );
}
