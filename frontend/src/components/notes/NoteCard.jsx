import { useEffect, useRef } from 'react';
import { Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { timeAgo } from '../../utils/dates.js';
import { truncate } from '../../utils/formatters.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

// One note. `note` comes from GET /api/notes (full content).
// The card only reports actions; the page runs the requests:
//   onEdit(note)  onDelete(note)  onTogglePin(note)
export default function NoteCard({
  note,
  highlighted = false,
  busy = false,
  onEdit,
  onDelete,
  onTogglePin,
}) {
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (highlighted) wrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  return (
    <div ref={wrapperRef} id={`note-${note.id}`} className="scroll-mt-24">
      <Card as="article" className={`h-full ${highlighted ? 'ring-2 ring-accent-400' : ''}`}>
        <div className="flex h-full flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-base font-semibold text-white">{note.title}</h3>
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              icon={note.pinned ? PinOff : Pin}
              onClick={() => onTogglePin?.(note)}
              disabled={busy}
              aria-pressed={Boolean(note.pinned)}
              aria-label={note.pinned ? `Unpin note: ${note.title}` : `Pin note: ${note.title}`}
              className={note.pinned ? 'text-accent-300' : ''}
            />
          </div>

          <p className="line-clamp-5 whitespace-pre-line break-words text-sm text-slate-400">
            {note.content ? truncate(note.content, 400) : 'No content'}
          </p>

          {note.tags?.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
              {note.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-navy-700 px-2 py-0.5 text-[11px] font-medium text-slate-300"
                >
                  #{tag}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              {note.topic && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: note.topic.color }}
                    aria-hidden="true"
                  />
                  {note.topic.name}
                </span>
              )}
              <span>Updated {timeAgo(note.updatedAt)}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Pencil}
                onClick={() => onEdit?.(note)}
                disabled={busy}
                aria-label={`Edit note: ${note.title}`}
              />
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Trash2}
                onClick={() => onDelete?.(note)}
                disabled={busy}
                aria-label={`Delete note: ${note.title}`}
                className="hover:text-red-300"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}