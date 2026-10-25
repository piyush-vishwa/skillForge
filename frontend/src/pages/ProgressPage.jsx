import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BookOpen, ChevronLeft, ChevronRight, History, Plus } from 'lucide-react';
import ManualSessionModal from '../components/sessions/ManualSessionModal.jsx';
import SessionHistoryTable from '../components/sessions/SessionHistoryTable.jsx';
import StudyTimerWidget from '../components/sessions/StudyTimerWidget.jsx';
import TopicCard from '../components/topics/TopicCard.jsx';
import TopicFormModal from '../components/topics/TopicFormModal.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Select from '../components/ui/Select.jsx';
import Skeleton, { SkeletonCard } from '../components/ui/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as sessionService from '../services/sessionService.js';
import * as topicService from '../services/topicService.js';
import { formatHours, getErrorMessage } from '../utils/formatters.js';
import { notifyRewards } from '../utils/xp.js';

const HISTORY_PAGE_SIZE = 10;

export default function ProgressPage() {
  const { refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = searchParams.get('focus');

  const topics = useFetch(() => topicService.listTopics(), []);

  const [historyTopic, setHistoryTopic] = useState('');
  const [page, setPage] = useState(1);
  const [historyKey, setHistoryKey] = useState(0);
  const history = useFetch(
    () => sessionService.listSessions({ page, limit: HISTORY_PAGE_SIZE, topic: historyTopic }),
    [page, historyTopic, historyKey]
  );

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [preferredTopic, setPreferredTopic] = useState('');

  const [busyTopicId, setBusyTopicId] = useState(null);
  // Bumped when a progress change fails, so the card's slider resets to the saved value.
  const [cardsVersion, setCardsVersion] = useState(0);

  // { topic, force, message } while the delete dialog is open.
  const [deleteState, setDeleteState] = useState(null);
  const [deletingTopic, setDeletingTopic] = useState(false);

  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [deletingSession, setDeletingSession] = useState(false);

  useEffect(() => {
    if (!focusId || !topics.data) return undefined;
    const timer = setTimeout(() => setSearchParams({}, { replace: true }), 4000);
    return () => clearTimeout(timer);
  }, [focusId, topics.data, setSearchParams]);

  const topicList = topics.data || [];
  const historyItems = history.data?.items || [];
  const meta = history.data?.meta;

  // ---- Sessions ----------------------------------------------------------

  const afterSessionChange = () => {
    topics.reload({ silent: true });
    setHistoryKey((key) => key + 1);
    setPage(1);
    refreshUser();
  };

  const handleStudy = (topic) => {
    // Reset first so choosing the same topic again still updates the timer's dropdown.
    setPreferredTopic('');
    setTimeout(() => setPreferredTopic(topic.id), 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDeleteSession = async () => {
    if (!sessionToDelete || deletingSession) return;
    setDeletingSession(true);
    try {
      await sessionService.deleteSession(sessionToDelete.id);
      toast.success('Session deleted');
      setSessionToDelete(null);
      topics.reload({ silent: true });
      if (historyItems.length === 1 && page > 1) setPage(page - 1);
      else setHistoryKey((key) => key + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingSession(false);
    }
  };

  // ---- Topics ------------------------------------------------------------

  const openNewTopic = () => {
    setEditingTopic(null);
    setTopicModalOpen(true);
  };

  const openEditTopic = (topic) => {
    setEditingTopic(topic);
    setTopicModalOpen(true);
  };

  const closeTopicModal = () => {
    setTopicModalOpen(false);
    setEditingTopic(null);
  };

  const handleProgress = async (topic, value) => {
    setBusyTopicId(topic.id);
    try {
      const result = await topicService.updateTopicProgress(topic.id, value);
      toast.success(value >= 100 ? 'Topic completed' : 'Progress updated');
      notifyRewards(result.rewards);
      if (result.rewards) refreshUser();
      topics.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setCardsVersion((version) => version + 1);
      topics.reload({ silent: true });
    } finally {
      setBusyTopicId(null);
    }
  };

  const openDeleteTopic = (topic) => {
    setDeleteState({
      topic,
      force: false,
      message:
        'This topic will be deleted. Notes keep existing but lose the topic link, and active goals on this topic are archived.',
    });
  };

  // First try a normal delete. A topic with study sessions returns 409, and the
  // dialog then asks for a second confirmation that also deletes that history.
  const confirmDeleteTopic = async () => {
    if (!deleteState || deletingTopic) return;
    setDeletingTopic(true);
    try {
      await topicService.deleteTopic(deleteState.topic.id, deleteState.force);
      toast.success('Topic deleted');
      setDeleteState(null);
      topics.reload({ silent: true });
      setHistoryKey((key) => key + 1);
      setPage(1);
      setHistoryTopic((current) => (current === deleteState.topic.id ? '' : current));
    } catch (error) {
      if (error?.response?.status === 409 && !deleteState.force) {
        setDeleteState({
          ...deleteState,
          force: true,
          message: `${getErrorMessage(error)} XP you already earned is kept.`,
        });
      } else {
        toast.error(getErrorMessage(error));
        setDeleteState(null);
        topics.reload({ silent: true });
      }
    } finally {
      setDeletingTopic(false);
    }
  };

  const historyTopicOptions = topicList.map((topic) => ({ value: topic.id, label: topic.name }));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Progress"
        description="Study with the timer, track your topics and review your history."
        actions={
          <Button icon={Plus} onClick={openNewTopic}>
            New topic
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <StudyTimerWidget
            topics={topicList}
            preferredTopicId={preferredTopic}
            onCompleted={afterSessionChange}
            onManual={() => setManualOpen(true)}
            onAddTopic={openNewTopic}
          />
        </div>

        <section className="lg:col-span-2" aria-labelledby="topics-heading">
          <h2 id="topics-heading" className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <BookOpen size={18} className="text-accent-300" aria-hidden="true" />
            Your topics
            {topics.data && <span className="text-sm font-normal text-slate-500">({topicList.length})</span>}
          </h2>

          {topics.loading && !topics.data && (
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1].map((index) => (
                <SkeletonCard key={index} lines={4} />
              ))}
            </div>
          )}

          {topics.error && !topics.data && (
            <div className="card">
              <ErrorState message={topics.error} onRetry={() => topics.reload()} />
            </div>
          )}

          {topics.data && topicList.length === 0 && (
            <div className="card">
              <EmptyState
                icon={BookOpen}
                title="No topics yet"
                description="Add the subjects you are learning, like React.js or Node.js. Study sessions are logged against a topic."
                action={
                  <Button icon={Plus} onClick={openNewTopic}>
                    Add your first topic
                  </Button>
                }
              />
            </div>
          )}

          {topicList.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {topicList.map((topic) => (
                <TopicCard
                  key={`${topic.id}-${cardsVersion}`}
                  topic={topic}
                  highlighted={topic.id === focusId}
                  busy={busyTopicId === topic.id}
                  onStudy={handleStudy}
                  onEdit={openEditTopic}
                  onDelete={openDeleteTopic}
                  onProgressChange={handleProgress}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <Card
        className="mt-6"
        padded={false}
        title="Study History"
        subtitle={meta ? `${formatHours(meta.totalHours)} across ${meta.total} ${meta.total === 1 ? 'session' : 'sessions'}` : undefined}
        icon={History}
        action={
          topicList.length > 0 ? (
            <Select
              aria-label="Filter history by topic"
              value={historyTopic}
              onChange={(event) => {
                setHistoryTopic(event.target.value);
                setPage(1);
              }}
              options={historyTopicOptions}
              placeholder="All topics"
              containerClassName="w-40 sm:w-48"
            />
          ) : null
        }
      >
        <div className="mt-4">
          {history.loading && !history.data && (
            <div className="space-y-3 px-5 pb-5" role="status" aria-label="Loading history">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          )}

          {history.error && !history.data && <ErrorState compact message={history.error} onRetry={() => history.reload()} />}

          {history.data && (
            <div className={history.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <SessionHistoryTable
                sessions={historyItems}
                onDelete={setSessionToDelete}
                busyId={deletingSession ? sessionToDelete?.id : null}
                emptyMessage={
                  historyTopic
                    ? 'No sessions for this topic yet.'
                    : 'Start the timer or log study time, and your sessions will appear here.'
                }
              />
              {meta && meta.pages > 1 && (
                <nav aria-label="History pages" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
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
                    Page {meta.page} of {meta.pages}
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
            </div>
          )}
        </div>
      </Card>

      <TopicFormModal
        open={topicModalOpen}
        onClose={closeTopicModal}
        topic={editingTopic}
        onSaved={(result) => {
          topics.reload({ silent: true });
          if (result.rewards) refreshUser();
        }}
      />

      <ManualSessionModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        topics={topicList}
        defaultTopic={preferredTopic}
        onSaved={afterSessionChange}
      />

      <ConfirmDialog
        open={Boolean(deleteState)}
        title={deleteState?.force ? 'Delete topic and its study history?' : 'Delete this topic?'}
        message={deleteState?.message}
        confirmLabel={deleteState?.force ? 'Delete everything' : 'Delete topic'}
        loading={deletingTopic}
        onConfirm={confirmDeleteTopic}
        onCancel={() => setDeleteState(null)}
      />

      <ConfirmDialog
        open={Boolean(sessionToDelete)}
        title="Delete this session?"
        message="It will be removed from your history, and your study totals and streak are recalculated. XP you already earned is kept."
        confirmLabel="Delete session"
        loading={deletingSession}
        onConfirm={confirmDeleteSession}
        onCancel={() => setSessionToDelete(null)}
      />
    </div>
  );
}