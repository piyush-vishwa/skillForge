import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Pencil, Play, Trash2 } from 'lucide-react';
import { TOPIC_STATUS_LABELS } from '../../utils/constants.js';
import { formatDateKey } from '../../utils/dates.js';
import { formatHours, pluralize } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';

const STATUS_TONES = { not_started: 'neutral', in_progress: 'accent', completed: 'success' };

// One learning topic. `topic` comes from GET /api/topics and includes
// studyHours, sessionsCount and lastStudiedDate (from saved sessions).
// The card only reports actions; the page runs the requests:
//   onEdit(topic)  onDelete(topic)  onStudy(topic)
//   onProgressChange(topic, value)   called once when the slider is released
export default function TopicCard({
  topic,
  highlighted = false,
  busy = false,
  onEdit,
  onDelete,
  onStudy,
  onProgressChange,
}) {
  const wrapperRef = useRef(null);
  const committed = useRef(topic.progress);
  const [value, setValue] = useState(topic.progress);

  useEffect(() => {
    setValue(topic.progress);
    committed.current = topic.progress;
  }, [topic.progress]);

  useEffect(() => {
    if (highlighted) wrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  // Sends the value once per change, even if several release events fire.
  const commit = () => {
    if (value === committed.current) return;
    committed.current = value;
    onProgressChange?.(topic, value);
  };

  const isCompleted = topic.status === 'completed';

  return (
    <div ref={wrapperRef} id={`topic-${topic.id}`} className="scroll-mt-24">
      <Card as="article" className={`h-full ${highlighted ? 'ring-2 ring-accent-400' : ''}`}>
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: topic.color }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-white">{topic.name}</h3>
                <p className="truncate text-xs text-slate-400">{topic.category || 'General'}</p>
              </div>
            </div>
            <Badge tone={STATUS_TONES[topic.status] || 'neutral'} icon={isCompleted ? CheckCircle2 : undefined}>
              {TOPIC_STATUS_LABELS[topic.status] || topic.status}
            </Badge>
          </div>

          {topic.description && <p className="line-clamp-2 text-sm text-slate-400">{topic.description}</p>}

          <div>
            <ProgressBar
              value={value}
              color={isCompleted ? 'green' : 'accent'}
              label="Progress"
              valueLabel={`${value}%`}
            />
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={value}
              disabled={busy}
              onChange={(event) => setValue(Number(event.target.value))}
              onMouseUp={commit}
              onTouchEnd={commit}
              onKeyUp={commit}
              aria-label={`Set progress for ${topic.name}`}
              className="mt-2 h-2 w-full cursor-pointer accent-accent-500 disabled:cursor-not-allowed"
            />
          </div>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} aria-hidden="true" />
              {topic.studyHours > 0 ? `${formatHours(topic.studyHours)} studied` : 'Not studied yet'}
            </span>
            {topic.sessionsCount > 0 && <span>{pluralize(topic.sessionsCount, 'session')}</span>}
            {topic.lastStudiedDate && <span>Last: {formatDateKey(topic.lastStudiedDate)}</span>}
          </p>

          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            {onStudy && (
              <Button size="sm" variant="secondary" icon={Play} onClick={() => onStudy(topic)} disabled={busy}>
                Study
              </Button>
            )}
            {!isCompleted && (
              <Button
                size="sm"
                variant="ghost"
                icon={CheckCircle2}
                onClick={() => onProgressChange?.(topic, 100)}
                disabled={busy}
              >
                Mark complete
              </Button>
            )}
            <div className="ml-auto flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Pencil}
                onClick={() => onEdit?.(topic)}
                disabled={busy}
                aria-label={`Edit topic: ${topic.name}`}
              />
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Trash2}
                onClick={() => onDelete?.(topic)}
                disabled={busy}
                aria-label={`Delete topic: ${topic.name}`}
                className="hover:text-red-300"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}