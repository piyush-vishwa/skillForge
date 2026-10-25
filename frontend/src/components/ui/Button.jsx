import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import Spinner from './Spinner.jsx';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-accent-600 to-accent-500 text-white shadow-lg shadow-accent-500/20 hover:from-accent-500 hover:to-accent-400 hover:shadow-glow',
  secondary:
    'border border-line bg-navy-800 text-slate-200 hover:border-accent-500/40 hover:bg-navy-700 hover:text-white',
  ghost: 'text-slate-300 hover:bg-navy-700 hover:text-white',
  danger:
    'bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/30 hover:bg-red-500/25 hover:text-red-200',
  success:
    'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30 hover:bg-emerald-500/25 hover:text-emerald-200',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

const ICON_ONLY_SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

const ICON_SIZES = { sm: 14, md: 16, lg: 18 };

// <Button>Save</Button>
// <Button variant="secondary" icon={Plus} onClick={...}>Add</Button>
// <Button to="/register">Get started</Button>           (renders a router Link)
// <Button iconOnly icon={Trash2} aria-label="Delete" />  (aria-label is required)
const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    icon: Icon,
    iconOnly = false,
    fullWidth = false,
    to,
    type = 'button',
    className = '',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  const classes = [
    'inline-flex shrink-0 select-none items-center justify-center rounded-xl font-medium transition duration-200',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant] || VARIANTS.primary,
    iconOnly ? ICON_ONLY_SIZES[size] || ICON_ONLY_SIZES.md : SIZES[size] || SIZES.md,
    fullWidth ? 'w-full' : '',
    isDisabled && to ? 'pointer-events-none opacity-50' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const iconSize = ICON_SIZES[size] || ICON_SIZES.md;

  const content = (
    <>
      {loading ? <Spinner size={iconSize} className="text-current" /> : Icon ? <Icon size={iconSize} aria-hidden="true" /> : null}
      {!iconOnly && children}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} aria-disabled={isDisabled || undefined} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;