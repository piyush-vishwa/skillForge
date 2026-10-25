import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Search, StickyNote, Target } from 'lucide-react';
import useDebounce from '../../hooks/useDebounce.js';
import { searchAll } from '../../services/searchService.js';
import { getErrorMessage } from '../../utils/formatters.js';
import Spinner from '../ui/Spinner.jsx';

const GROUPS = [
  { key: 'goals', label: 'Goals', icon: Target },
  { key: 'topics', label: 'Topics', icon: BookOpen },
  { key: 'notes', label: 'Notes', icon: StickyNote },
];

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent);
const SHORTCUT_LABEL = isMac ? '⌘K' : 'Ctrl K';

// Searches the signed-in user's goals, topics and notes through GET /api/search.
// Picking a result opens its page with ?focus=<id>. Keyboard: Ctrl/Cmd+K to
// focus, arrow keys to move, Enter to open, Escape to close.
export default function GlobalSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(0);

  const trimmed = query.trim();
  const debounced = useDebounce(trimmed, 300);
  const canSearch = trimmed.length >= 2;

  useEffect(() => {
    if (debounced.length < 2) return undefined;
    let cancelled = false;

    searchAll(debounced)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setError({ query: debounced, message: getErrorMessage(err) });
      });

    return () => {
      cancelled = true;
    };
  }, [debounced]);

  // Only results that belong to the text currently in the box are shown, so
  // stale results never appear while a new search is pending.
  const current = canSearch && data && data.query === trimmed ? data : null;
  const currentError = canSearch && error && error.query === trimmed ? error.message : null;
  const pending = canSearch && !current && !currentError;

  const sections = useMemo(() => {
    let offset = 0;
    return GROUPS.map((group) => {
      const items = current?.results?.[group.key] || [];
      const section = { group, items, start: offset };
      offset += items.length;
      return section;
    }).filter((section) => section.items.length > 0);
  }, [current]);

  const flat = useMemo(() => sections.flatMap((section) => section.items), [sections]);

  useEffect(() => {
    setActive(0);
  }, [current]);

  // Ctrl/Cmd + K focuses the search box from anywhere.
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onMouseDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  const select = (item) => {
    navigate(`${item.link}?focus=${item.id}`);
    setQuery('');
    setData(null);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, Math.max(flat.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      if (open && flat[active]) {
        event.preventDefault();
        select(flat[active]);
      }
    } else if (event.key === 'Escape') {
      if (open) {
        setOpen(false);
      } else {
        setQuery('');
        inputRef.current?.blur();
      }
    }
  };

  const showPanel = open;
  const activeId = flat[active] ? `${listId}-opt-${active}` : undefined;

  return (
    <div ref={wrapperRef} className="relative min-w-0 max-w-md flex-1">
      <Search
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        maxLength={80}
        placeholder="Search goals, topics, notes..."
        aria-label="Search goals, topics and notes"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        className="input-base h-10 rounded-xl bg-navy-800/80 py-0 pl-10 pr-4 sm:pr-20 [&::-webkit-search-cancel-button]:hidden"
      />
      {!query && (
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-navy-900 px-1.5 py-0.5 text-[11px] font-medium text-slate-400 sm:inline-block">
          {SHORTCUT_LABEL}
        </kbd>
      )}

      {showPanel && (
        <div className="card absolute inset-x-0 top-full z-40 mt-2 max-h-96 animate-pop-in overflow-y-auto bg-navy-800 p-1.5">
          {!canSearch && (
            <p className="px-3 py-4 text-center text-sm text-slate-400">
              Type at least 2 characters to search your goals, topics and notes.
            </p>
          )}

          {pending && (
            <div className="flex items-center justify-center gap-2 px-3 py-5 text-sm text-slate-400">
              <Spinner size={16} label="Searching" />
              Searching...
            </div>
          )}

          {currentError && (
            <p role="alert" className="px-3 py-4 text-center text-sm text-red-300">
              {currentError}
            </p>
          )}

          {current && flat.length === 0 && (
            <p className="px-3 py-5 text-center text-sm text-slate-400">
              No results for <span className="text-white">"{current.query}"</span>
            </p>
          )}

          {current && flat.length > 0 && (
            <div id={listId} role="listbox" aria-label="Search results">
              {sections.map(({ group, items, start }) => {
                const Icon = group.icon;
                return (
                  <div key={group.key} role="group" aria-label={group.label} className="py-1">
                    <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {group.label}
                    </p>
                    {items.map((item, offset) => {
                      const index = start + offset;
                      const isActive = index === active;
                      return (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          role="option"
                          id={`${listId}-opt-${index}`}
                          aria-selected={isActive}
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => select(item)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                            isActive ? 'bg-accent-500/15' : 'hover:bg-navy-700/60'
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-700 text-accent-300">
                            <Icon size={15} aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-white">{item.title}</span>
                            {item.subtitle && (
                              <span className="block truncate text-xs text-slate-400">{item.subtitle}</span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}