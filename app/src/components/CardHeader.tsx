interface CardHeaderProps {
  title: string;
  count?: number;
  action?: React.ReactNode;
}

/**
 * The header every dashboard card shares: title, optional count, buttons on the
 * right, and a thin divider underneath.
 */
export default function CardHeader({ title, count, action }: CardHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider px-5 py-3.5">
      <div className="flex items-center gap-2">
        <h2 className="font-bold">{title}</h2>
        {count !== undefined && (
          <span className="rounded-full bg-primary-light px-2 py-px text-xs font-medium text-primary">{count}</span>
        )}
      </div>
      <div className="flex items-center gap-1.5">{action}</div>
    </div>
  );
}
