import { useEffect, useState } from 'react';
import { BookOpen, Pause, Play, Plus, Save, Timer, Trash2 } from 'lucide-react';
import useStudyTimer from '../../hooks/useStudyTimer.js';
import { formatTimer } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Select from '../ui/Select.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import Textarea from '../ui/Textarea.jsx';

// Study timer card. The open session is stored on the server, so it survives
// reloads. The saved duration is always calculated by the server.
//   <StudyTimerWidget topics={topics} preferredTopicId={id} onCompleted={handleDone}
//                     onManual={openManual} onAddTopic={openTopicForm} />
export default function StudyTimerWidget({
  topics = [],
  preferredTopicId = '',
  onCompleted,
  onManual,
  onAddTopic,
}) {
  const timer = useStudyTimer({ onCompleted });
  const { session } = timer;

  const [topicId, setTopicId] = useState(preferredTopicId || '');
  const [topicError, setTopicError] = useState(null);
  const [notes, setNotes] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (preferredTopicId) {
      setTopicId(preferredTopicId);
      setTopicError(null);
    }
  }, [preferredTopicId]);

  // Notes belong to the open session. Reset them when it starts or ends.
  useEffect(() => {
    setNotes(session?.notes || '');
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const topicOptions = topics.map((topic) => ({ value: topic.id, label: topic.name }));

  const handleStart = async () => {
    if (!topics.some((topic) => topic.id === topicId)) {
      setTopicError('Choose a topic to study');
      return;
    }
    setTopicError(null);
    await timer.start(topicId, notes);
  };

  const handleDiscard = async () => {
    const result = await timer.discard();
    if (result) setConfirmDiscard(false);
  };

  const manualButton = onManual ? (
    <Button size="sm" variant="ghost" icon={Plus} onClick={onManual} disabled={timer.busy}>
      Log time manually
    </Button>
  ) : null;

  let body;

  if (timer.loading) {
    body = (
      <div className="space-y-4" role="status" aria-label="Loading timer">
        <Skeleton className="h-16 w-48" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  } else if (timer.loadError && !session) {
    body = <ErrorState compact message={timer.loadError} onRetry={() => timer.reload()} />;
  } else if (session) {
    const running = timer.isRunning;
    body = (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-white">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: session.topic?.color || '#8b5cf6' }}
              aria-hidden="true"
            />
            <span className="truncate">{session.topic?.name || 'Study session'}</span>
          </span>
          <Badge tone={running ? 'success' : 'warning'}>{running ? 'Running' : 'Paused'}</Badge>
        </div>

        <p
          role="timer"
          aria-live="off"
          aria-label="Elapsed study time"
          className={`text-center text-5xl font-bold tabular-nums tracking-tight sm:text-6xl ${
            running ? 'text-white' : 'text-slate-400'
          }`}
        >
          {formatTimer(timer.elapsedSeconds)}
        </p>

        <Textarea
          label="Session notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={500}
          showCount
          placeholder="What are you working on? (optional)"
          disabled={timer.busy}
        />

        <div className="flex flex-wrap items-center gap-2">
          {running ? (
            <Button variant="secondary" icon={Pause} onClick={timer.pause} disabled={timer.busy}>
              Pause
            </Button>
          ) : (
            <Button variant="secondary" icon={Play} onClick={timer.resume} disabled={timer.busy}>
              Resume
            </Button>
          )}
          <Button
            icon={Save}
            onClick={() => timer.end(notes)}
            loading={timer.busy}
            disabled={!timer.canSave}
            title={timer.canSave ? 'Save this session' : 'Study for at least 1 minute to save'}
          >
            End and save
          </Button>
          <Button
            variant="ghost"
            icon={Trash2}
            onClick={() => setConfirmDiscard(true)}
            disabled={timer.busy}
            className="ml-auto hover:text-red-300"
          >
            Discard
          </Button>
        </div>

        {!timer.canSave && (
          <p className="text-xs text-slate-500">
            Sessions must be at least 1 minute long to be saved. Time is calculated by the server.
          </p>
        )}
      </div>
    );
  } else if (topics.length === 0) {
    body = (
      <EmptyState
        compact
        icon={BookOpen}
        title="Add a topic first"
        description="Study sessions are logged against a topic, like React.js or Node.js."
        action={
          onAddTopic ? (
            <Button size="sm" onClick={onAddTopic}>
              Add a topic
            </Button>
          ) : null
        }
      />
    );
  } else {
    body = (
      <div className="space-y-4">
        <p role="timer" aria-live="off" className="text-center text-5xl font-bold tabular-nums tracking-tight text-slate-600 sm:text-6xl">
          {formatTimer(0)}
        </p>
        <Select
          label="Topic"
          value={topicId}
          onChange={(event) => {
            setTopicId(event.target.value);
            setTopicError(null);
          }}
          options={topicOptions}
          placeholder="Choose a topic"
          error={topicError}
          disabled={timer.busy}
        />
        <Textarea
          label="Session notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={500}
          showCount
          placeholder="What will you work on? (optional)"
          disabled={timer.busy}
        />
        <Button icon={Play} onClick={handleStart} loading={timer.busy} fullWidth>
          Start studying
        </Button>
      </div>
    );
  }

  return (
    <>
      <Card title="Study Timer" icon={Timer} action={manualButton}>
        {body}
      </Card>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this session?"
        message="The time you have studied in this session will not be saved and you will not earn XP for it."
        confirmLabel="Discard session"
        loading={timer.busy}
        onConfirm={handleDiscard}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}