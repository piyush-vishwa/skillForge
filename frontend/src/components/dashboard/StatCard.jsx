import { Link } from 'react-router-dom';
import ProgressBar from '../ui/ProgressBar.jsx';
import Skeleton from '../ui/Skeleton.jsx';

// Full class names are written out so Tailwind can detect them.
const TONES = {
  violet: { icon: 'bg-violet-500/15 text-violet-300 ring-violet-500/30', bar: 'accent' },
  green: { icon: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30', bar: 'green' },
  orange: { icon: 'bg-orange-500/15 text-orange-300 ring-orange-500/30', bar: 'orange' },
  blue: { icon: 'bg-sky-500/15 text-sky-300 ring-sky-500/30', bar: 'blue' },
};

// <StatCard icon={Zap} label="Total XP" value="1,240" description="+120 XP this week" tone="violet" />
// - `progress` (0..100) adds a progress bar.
// - `to` turns the whole card into a link.
// - `loading` shows a skeleton. `unavailable` shows a dash when the request failed.
export default function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  description,
  tone = 'violet',
  progress,
  to,
  loading = false,
  unavailable = false,
  className = '',
}) {
  const styles = TONES[tone] || TONES.violet;
  const Wrapper = to ? Link : 'div';
  const wrapperProps = to ? { to } : {};

  return (
    <Wrapper
      {...wrapperProps}
      className={`card block p-5 ${to ? 'card-hover' : ''} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-400">{label}</p>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${styles.icon}`}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>

      {loading ? (
        <div className="mt-3 space-y-3" role="status" aria-label={`Loading ${label}`}>
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      ) : (
        <>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-white">
            {unavailable ? '-' : value}
            {!unavailable && suffix && (
              <span className="ml-1.5 text-base font-medium text-slate-400">{suffix}</span>
            )}
          </p>

          {!unavailable && progress !== undefined && (
            <ProgressBar value={progress} color={styles.bar} size="sm" className="mt-3" label={label} />
          )}

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {unavailable ? 'Could not load this statistic.' : description}
          </p>
        </>
      )}
    </Wrapper>
  );
}