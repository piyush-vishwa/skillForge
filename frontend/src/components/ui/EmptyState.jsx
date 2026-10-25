import { Inbox } from 'lucide-react';

// <EmptyState icon={StickyNote} title="No notes yet" description="..." action={<Button>Add note</Button>} />
// `compact` uses less padding, for small cards on the dashboard.
export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-6' : 'px-6 py-14'
      } ${className}`}
    >
      <span
        className={`flex items-center justify-center rounded-2xl bg-accent-500/10 text-accent-300 ring-1 ring-inset ring-accent-500/20 ${
          compact ? 'h-11 w-11' : 'h-14 w-14'
        }`}
      >
        <Icon size={compact ? 20 : 26} aria-hidden="true" />
      </span>
      {title && (
        <h3 className={`font-semibold text-white ${compact ? 'mt-3 text-sm' : 'mt-4 text-base'}`}>
          {title}
        </h3>
      )}
      {description && (
        <p className={`max-w-sm text-slate-400 ${compact ? 'mt-1 text-xs' : 'mt-1.5 text-sm'}`}>
          {description}
        </p>
      )}
      {action && <div className={compact ? 'mt-3' : 'mt-5'}>{action}</div>}
    </div>
  );
}