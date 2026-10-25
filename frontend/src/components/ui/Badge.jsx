const TONES = {
  neutral: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  accent: 'bg-accent-500/15 text-accent-300 ring-accent-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  warning: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
  danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
  info: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
};

// <Badge tone="success">Completed</Badge>
// <Badge styles={PRIORITY_STYLES[goal.priority]}>High</Badge>
// `styles` replaces the tone with custom color classes, for example the
// PRIORITY_STYLES and GOAL_STATUS_STYLES maps from utils/constants.js.
export default function Badge({ tone = 'neutral', styles, icon: Icon, className = '', children }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        styles || TONES[tone] || TONES.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}