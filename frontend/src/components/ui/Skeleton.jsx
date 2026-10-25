// Placeholder block shown while data loads: <Skeleton className="h-4 w-32" />
export default function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

// A card-shaped placeholder with a title line and `lines` text lines.
export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`card p-5 ${className}`} role="status" aria-label="Loading">
      <Skeleton className="h-5 w-1/3" />
      <div className="mt-5 space-y-3">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} className={`h-4 ${index === lines - 1 ? 'w-2/3' : 'w-full'}`} />
        ))}
      </div>
    </div>
  );
}