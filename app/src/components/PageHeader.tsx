interface PageHeaderProps {
  title: React.ReactNode;
  /** One line under the title about what the page is for */
  description?: React.ReactNode;
  /** Buttons or pickers on the right (they wrap under the title on narrow screens) */
  actions?: React.ReactNode;
}

/** The top of every portal page: title, optional description, and actions on the right */
export default function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-80">
        <h1 className="text-2xl leading-tight font-bold">{title}</h1>
        {description && <p className="mt-1 max-w-180 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
