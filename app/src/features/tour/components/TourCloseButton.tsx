import Icon from "@icons/Icon";

/** The x in the corner of every tour card: ends the tour */
export default function TourCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="End tour"
      title="End tour"
      className="-mt-1 -mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 focus-visible:outline-white">
      <Icon name="close" size={16} />
    </button>
  );
}
