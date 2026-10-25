import { useEffect, useState } from 'react';

// Returns `value` only after it has stopped changing for `delay` milliseconds.
// Used for search boxes so the API is not called on every keystroke.
export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}