import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

// <ErrorState message={error} onRetry={reload} />
// `message` is the readable string from useFetch's `error`.
export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  compact = false,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-6' : 'px-6 py-14'
      } ${className}`}
    >
      <span
        className={`flex items-center justify-center rounded-2xl bg-red-500/10 text-red-300 ring-1 ring-inset ring-red-500/25 ${
          compact ? 'h-11 w-11' : 'h-14 w-14'
        }`}
      >
        <AlertCircle size={compact ? 20 : 26} aria-hidden="true" />
      </span>
      <h3 className={`font-semibold text-white ${compact ? 'mt-3 text-sm' : 'mt-4 text-base'}`}>
        {title}
      </h3>
      {message && (
        <p className={`max-w-sm text-slate-400 ${compact ? 'mt-1 text-xs' : 'mt-1.5 text-sm'}`}>
          {message}
        </p>
      )}
      {onRetry && (
        <Button
          variant="secondary"
          size={compact ? 'sm' : 'md'}
          icon={RefreshCw}
          onClick={onRetry}
          className={compact ? 'mt-3' : 'mt-5'}
        >
          Try again
        </Button>
      )}
    </div>
  );
}