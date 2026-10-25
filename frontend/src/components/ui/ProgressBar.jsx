// <ProgressBar value={72} />
// <ProgressBar value={hours / target * 100} color="green" label="React.js" valueLabel="8 / 10 h" />
// `value` is clamped to 0..100. A missing value is shown as 0.
const FILLS = {
  accent: 'bg-gradient-to-r from-accent-600 to-accent-400',
  green: 'bg-gradient-to-r from-emerald-600 to-emerald-400',
  orange: 'bg-gradient-to-r from-orange-600 to-amber-400',
  blue: 'bg-gradient-to-r from-blue-600 to-sky-400',
  red: 'bg-gradient-to-r from-red-600 to-red-400',
};

const HEIGHTS = {
  sm: 'h-1.5',
  md: 'h-2',
  lg: 'h-3',
};

export default function ProgressBar({
  value = 0,
  color = 'accent',
  size = 'md',
  label,
  valueLabel,
  className = '',
}) {
  const numeric = Number(value);
  const percent = Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;

  return (
    <div className={className}>
      {(label || valueLabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          {label && <span className="truncate font-medium text-slate-300">{label}</span>}
          {valueLabel && <span className="shrink-0 tabular-nums text-slate-400">{valueLabel}</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-label={typeof label === 'string' ? label : 'Progress'}
        className={`w-full overflow-hidden rounded-full bg-navy-600/70 ${HEIGHTS[size] || HEIGHTS.md}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${FILLS[color] || FILLS.accent}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}