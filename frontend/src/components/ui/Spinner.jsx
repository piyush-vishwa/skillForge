import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 20, className = 'text-accent-400', label }) {
  return (
    <span role="status" className="inline-flex items-center">
      <Loader2 size={size} className={`animate-spin ${className}`} aria-hidden="true" />
      <span className="sr-only">{label || 'Loading'}</span>
    </span>
  );
}