// <Card title="Recent Topics" icon={BookOpen} action={<Link ...>View all</Link>}>...</Card>
// - With `title` or `action`, a header row is shown above the content.
// - `padded={false}` removes the content padding (for tables and lists).
// - `hover` adds the hover border/background effect (for clickable cards).
export default function Card({
  as: Tag = 'section',
  title,
  subtitle,
  icon: Icon,
  action,
  hover = false,
  padded = true,
  className = '',
  bodyClassName = '',
  children,
  ...props
}) {
  const hasHeader = Boolean(title || action);

  let bodyPadding = '';
  if (padded) bodyPadding = hasHeader ? 'px-5 pb-5 pt-4' : 'p-5';

  return (
    <Tag className={['card', hover ? 'card-hover' : '', className].filter(Boolean).join(' ')} {...props}>
      {hasHeader && (
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-500/15 text-accent-300 ring-1 ring-inset ring-accent-500/25">
                <Icon size={18} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="truncate text-base font-semibold text-white">{title}</h2>}
              {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={[bodyPadding, bodyClassName].filter(Boolean).join(' ')}>{children}</div>
    </Tag>
  );
}