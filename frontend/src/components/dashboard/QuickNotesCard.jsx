import { Link } from 'react-router-dom';
import { Pencil, Pin, Plus, StickyNote, Trash2 } from 'lucide-react';
import { timeAgo } from '../../utils/dates.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

// Quick Notes card. `notes` is the response of GET /api/dashboard/recent-notes
// (each note has `preview` instead of `content`).
// The card only reports clicks: the page opens the form and confirm dialog.
//   onAdd()          open an empty note form
//   onEdit(note)     the page should load the full note before editing
//   onDelete(note)   the page should ask for confirmation, then delete
export default function QuickNotesCard({
  notes,
  loading = false,
  error = null,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
}) {
  return (
    <Card
      title="Quick Notes"
      icon={StickyNote}
      action={
        <Button size="sm" icon={Plus} onClick={onAdd}>
          Add note
        </Button>
      }
    >
      {loading && !notes && (
        <div className="space-y-4" role="status" aria-label="Loading notes">
          {[0, 1, 2].map((index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          ))}
        </div>
      )}

      {error && !notes && <ErrorState compact message={error} onRetry={onRetry} />}

      {notes && notes.length === 0 && (
        <EmptyState
          compact
          icon={StickyNote}
          title="No notes yet"
          description="Capture what you learn so you can review it later."
          action={
            <Button size="sm" variant="secondary" icon={Plus} onClick={onAdd}>
              Write your first note
            </Button>
          }
        />
      )}

      {notes && notes.length > 0 && (
        <>
          <ul className="divide-y divide-line">
            {notes.map((note) => (
              <li key={note.id} className="flex items-start gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/notes?focus=${note.id}`}
                      className="truncate text-sm font-medium text-white hover:text-accent-300"
                    >
                      {note.title}
                    </Link>
                    {note.pinned && (
                      <Pin size={12} className="shrink-0 text-accent-300" aria-label="Pinned" />
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                    {note.preview || 'No content'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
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
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    icon={Pencil}
                    onClick={() => onEdit(note)}
                    aria-label={`Edit note: ${note.title}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    icon={Trash2}
                    onClick={() => onDelete(note)}
                    aria-label={`Delete note: ${note.title}`}
                    className="hover:text-red-300"
                  />
                </div>
              </li>
            ))}
          </ul>
          <Link
            to="/notes"
            className="mt-4 block text-center text-xs font-medium text-accent-300 hover:underline"
          >
            View all notes
          </Link>
        </>
      )}
    </Card>
  );
}