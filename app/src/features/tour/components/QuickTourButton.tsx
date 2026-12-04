import Icon from "@icons/Icon";

/** "Quick tour" next to the date in the top bar; on phones just the compass icon */
export default function QuickTourButton({ onStart }: { onStart: () => void }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2 text-caption font-semibold text-ink transition-colors hover:border-primary/40 hover:bg-primary-light sm:px-2.5">
      <Icon name="compass" size={16} className="text-primary" />
      <span className="sr-only sm:not-sr-only">Quick tour</span>
    </button>
  );
}
