// One page title treatment for the whole app: a single-colour heading, an
// optional subtitle, and an optional action on the right. Pages were drifting
// between text-xl/semibold and text-2xl/bold with and without subtitles.
export default function PageHeader({
  title,
  accent,
  subtitle,
  action,
}: {
  title: string;
  /** Second half of the heading. Rendered in the same colour as the first. */
  accent?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-navy-900">
          {title}
          {accent && <> {accent}</>}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
