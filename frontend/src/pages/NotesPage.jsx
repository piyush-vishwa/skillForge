import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Pin, Plus, Search, StickyNote } from 'lucide-react';
import NoteCard from '../components/notes/NoteCard.jsx';
import NoteFormModal from '../components/notes/NoteFormModal.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Select from '../components/ui/Select.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import useDebounce from '../hooks/useDebounce.js';
import useFetch from '../hooks/useFetch.js';
import * as noteService from '../services/noteService.js';
import * as topicService from '../services/topicService.js';
import { getErrorMessage } from '../utils/formatters.js';

const PAGE_SIZE = 12;

export default function NotesPage() {
  const { refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = searchParams.get('focus');

  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim(), 300);

  const notes = useFetch(
    () =>
      noteService.listNotes({
        search: debouncedSearch,
        topic: topicFilter,
        pinned: pinnedOnly ? 'true' : undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [debouncedSearch, topicFilter, pinnedOnly, page]
  );
  const topics = useFetch(() => topicService.listTopics(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!focusId || !notes.data) return undefined;
    const timer = setTimeout(() => setSearchParams({}, { replace: true }), 4000);
    return () => clearTimeout(timer);
  }, [focusId, notes.data, setSearchParams]);

  const list = notes.data?.items || [];
  const meta = notes.data?.meta;
  const hasFilters = Boolean(debouncedSearch || topicFilter || pinnedOnly);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setEditing(note);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const clearFilters = () => {
    setSearch('');
    setTopicFilter('');
    setPinnedOnly(false);
    setPage(1);
  };

  const handleTogglePin = async (note) => {
    setBusyId(note.id);
    try {
      await noteService.updateNote(note.id, { pinned: !note.pinned });
      toast.success(note.pinned ? 'Note unpinned' : 'Note pinned');
      notes.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      notes.reload({ silent: true });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!noteToDelete || deleting) return;
    setDeleting(true);
    try {
      await noteService.deleteNote(noteToDelete.id);
      toast.success('Note deleted');
      setNoteToDelete(null);
      // Deleting the last note on a page moves back one page.
      if (list.length === 1 && page > 1) setPage(page - 1);
      else notes.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const topicOptions = (topics.data || []).map((topic) => ({ value: topic.id, label: topic.name }));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Notes"
        description="Capture what you learn and find it again later."
        actions={
          <Button icon={Plus} onClick={openNew}>
            New note
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="relative min-w-0 flex-1 basis-64">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            maxLength={100}
            placeholder="Search titles, content and tags..."
            aria-label="Search notes"
            className="input-base h-10 py-0 pl-10"
          />
        </div>

        <Select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(event) => {
            setTopicFilter(event.target.value);
            setPage(1);
          }}
          options={topicOptions}
          placeholder="All topics"
          containerClassName="w-44"
        />

        <Button
          variant={pinnedOnly ? 'primary' : 'secondary'}
          icon={Pin}
          aria-pressed={pinnedOnly}
          onClick={() => {
            setPinnedOnly((value) => !value);
            setPage(1);
          }}
        >
          Pinned
        </Button>
      </div>

      {notes.loading && !notes.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <SkeletonCard key={index} lines={4} />
          ))}
        </div>
      )}

      {notes.error && !notes.data && (
        <div className="card">
          <ErrorState message={notes.error} onRetry={() => notes.reload()} />
        </div>
      )}

      {notes.data && list.length === 0 && (
        <div className="card">
          {hasFilters ? (
            <EmptyState
              icon={StickyNote}
              title="No notes found"
              description="No notes match your search or filters."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={StickyNote}
              title="No notes yet"
              description="Write down what you learn, tag it and pin the important ones."
              action={
                <Button icon={Plus} onClick={openNew}>
                  Write your first note
                </Button>
              }
            />
          )}
        </div>
      )}

      {list.length > 0 && (
        <>
          <div className={`grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${notes.loading ? 'opacity-60' : ''}`}>
            {list.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                highlighted={note.id === focusId}
                busy={busyId === note.id}
                onEdit={openEdit}
                onDelete={setNoteToDelete}
                onTogglePin={handleTogglePin}
              />
            ))}
          </div>

          {meta && meta.pages > 1 && (
            <nav aria-label="Notes pages" className="mt-6 flex items-center justify-between gap-3">
              <Button
                size="sm"
                variant="secondary"
                icon={ChevronLeft}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
              >
                Previous
              </Button>
              <span className="text-xs tabular-nums text-slate-400">
                Page {meta.page} of {meta.pages} · {meta.total} notes
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPage((current) => Math.min(meta.pages, current + 1))}
                disabled={page >= meta.pages}
              >
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}

      <NoteFormModal
        open={modalOpen}
        onClose={closeModal}
        note={editing}
        topics={topics.data || []}
        defaultTopic={topicFilter}
        onSaved={(result) => {
          notes.reload({ silent: true });
          if (result.rewards) refreshUser();
        }}
      />

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        title="Delete this note?"
        message={noteToDelete ? `"${noteToDelete.title}" will be permanently deleted.` : ''}
        confirmLabel="Delete note"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}