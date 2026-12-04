import CloseIcon from "@icons/CloseIcon";
import type { QuickLink } from "../types";

interface QuickLinkItemProps {
  link: QuickLink;
  onRemove: (id: number) => void;
}

/**
 * Renders one shortcut in the nav bar
 * - Placeholder links (`#`) stay in the same tab, real links open a new one
 * - Pale blue with black text, a little darker on hover
 * - Hovering shows a small remove button in the corner (`group-hover`)
 */
export default function QuickLinkItem({ link, onRemove }: QuickLinkItemProps) {
  const isPlaceholder = link.url === "#";

  return (
    <div className="group relative flex items-center rounded-card border border-primary/15 bg-primary-light py-1.5 pr-1.5 pl-2 text-ink transition-colors hover:border-primary/30 hover:bg-divider">
      <a
        href={link.url}
        target={isPlaceholder ? undefined : "_blank"}
        rel={isPlaceholder ? undefined : "noreferrer"}
        className="flex min-w-0 items-center gap-1.5">
        <span className="text-sm font-semibold whitespace-nowrap">{link.label}</span>
      </a>

      <button
        onClick={() => onRemove(link.id)}
        aria-label={`Remove ${link.label}`}
        title={`Remove ${link.label}`}
        className="absolute -top-2 -right-2 hidden size-4.5 items-center justify-center rounded-full border border-primary/35 bg-white text-primary shadow-sm group-hover:flex focus-visible:flex">
        <CloseIcon size={9} />
      </button>
    </div>
  );
}
