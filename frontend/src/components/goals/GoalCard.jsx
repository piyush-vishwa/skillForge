import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Trash2,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { GOAL_STATUS_STYLES, GOAL_TYPE_LABELS, PRIORITY_STYLES } from '../../utils/constants.js';
import { formatDate, formatDateKey, todayKey } from '../../utils/dates.js';
import { formatHours } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// One learning goal. `goal` comes from GET /api/goals and includes a computed
// `progress` object ({ current, target, unit, percent, remaining, isTargetMet }).
// The card only reports actions; the page runs the requests:
//   onEdit(goal)  onDelete(goal)  onComplete(goal)  onToggleArchive(goal)
//   onUpdateQuantity(goal, value)  -> may return a promise
export default function GoalCard({
  goal,
  highlighted = false,
  busy = false,
  onEdit,
  onDelete,
  onComplete,
  onToggleArchive,
  onUpdateQuantity,
}) {
  const { user } = useAuth();
  const wrapperRef = useRef(null);
  const progress = goal.progress || { current: 0, target: goal.targetValue, percent: 0, remaining: 0, isTargetMet: false };

  const isQuantity = goal.targetType === 'quantity';
  const isActive = goal.status === 'active';
  const isCompleted = goal.status === 'completed';
  const isArchived = goal.status === 'archived';
  const today = todayKey(user?.timezone);
  const overdue =
    isActive && goal.type === 'one_time' && goal.dueDate && goal.dueDate < today && !progress.isTargetMet;

  const [quantity, setQuantity] = useState(String(progress.current));
  const [quantityError, setQuantityError] = useState(null);
  const [savingQuantity, setSavingQuantity] = useState(false);

  useEffect(() => {
    setQuantity(String(progress.current));
    setQuantityError(null);
  }, [progress.current]);

  useEffect(() => {
    if (highlighted) wrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  const formatValue = (value) => (isQuantity ? `${value}${progress.unit ? ` ${progress.unit}` : ''}` : formatHours(value));

  let periodLabel;
  if (goal.type === 'daily') periodLabel = 'Today';
  else if (goal.type === 'weekly') periodLabel = 'This week';
  else {
    periodLabel = formatDateKey(goal.startDate);
    if (goal.dueDate) periodLabel += ` to ${formatDateKey(goal.dueDate)}`;
  }

  const submitQuantity = async (event) => {
    event.preventDefault();
    const value = Number(quantity);
    if (quantity === '' || !Number.isFinite(value) || value < 0) {
      setQuantityError('Enter 0 or more');
      return;
    }
    setQuantityError(null);
    setSavingQuantity(true);
    try {
      await onUpdateQuantity?.(goal, value);
    } finally {
      setSavingQuantity(false);
    }
  };

  const disabled = busy || savingQuantity;

  return (
    <div ref={wrapperRef} id={`goal-${goal.id}`} className="scroll-mt-24">
      <Card
        as="article"
        className={`h-full ${highlighted ? 'ring-2 ring-accent-400' : ''} ${isArchived ? 'opacity-75' : ''}`}
      >
        <div className="flex flex-col gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge styles={GOAL_STATUS_STYLES[goal.status]}>{capitalize(goal.status)}</Badge>
              <Badge tone="neutral">{GOAL_TYPE_LABELS[goal.type] || goal.type}</Badge>
              <Badge styles={PRIORITY_STYLES[goal.priority]}>{capitalize(goal.priority)}</Badge>
              {overdue && <Badge tone="danger">Overdue</Badge>}
            </div>

            <h3 className="mt-3 text-base font-semibold text-white">{goal.title}</h3>
            {goal.description && (
              <p className="mt-1 line-clamp-3 text-sm text-slate-400">{goal.description}</p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              {goal.topic?.name && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: goal.topic.color || '#8b5cf6' }}
                    aria-hidden="true"
                  />
                  {goal.topic.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock size={13} aria-hidden="true" />
                {periodLabel}
              </span>
            </div>
          </div>

          <div>
            <ProgressBar
              value={progress.percent}
              color={progress.isTargetMet ? 'green' : 'accent'}
              label={isCompleted ? 'Final progress' : 'Progress'}
              valueLabel={`${formatValue(progress.current)} / ${formatValue(progress.target)}`}
            />
            {isActive && !progress.isTargetMet && (
              <p className="mt-1.5 text-xs text-slate-500">
                {formatValue(progress.remaining)} to go
                {!isQuantity && ' · counted automatically from your study sessions'}
              </p>
            )}
            {isActive && progress.isTargetMet && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 size={13} aria-hidden="true" />
                Target reached. You can complete this goal.
              </p>
            )}
            {isCompleted && goal.completedAt && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 size={13} aria-hidden="true" />
                Completed {formatDate(goal.completedAt, user?.timezone)}
              </p>
            )}
          </div>

          {isActive && isQuantity && (
            <form onSubmit={submitQuantity} className="flex items-start gap-2" noValidate>
              <div className="min-w-0 flex-1">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  disabled={disabled}
                  aria-label={`Completed amount for ${goal.title}`}
                  aria-invalid={quantityError ? 'true' : undefined}
                  className={`input-base h-9 py-0 ${quantityError ? 'input-error' : ''}`}
                />
                {quantityError && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {quantityError}
                  </p>
                )}
              </div>
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                loading={savingQuantity}
                disabled={busy || Number(quantity) === progress.current}
                className="h-9"
              >
                Update
              </Button>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            {isActive && (
              <Button
                size="sm"
                variant="success"
                icon={CheckCircle2}
                onClick={() => onComplete?.(goal)}
                disabled={disabled || !progress.isTargetMet}
                title={progress.isTargetMet ? 'Mark this goal as completed' : 'Reach your target to complete this goal'}
              >
                Complete
              </Button>
            )}
            {!isCompleted && (
              <Button
                size="sm"
                variant="ghost"
                icon={isArchived ? ArchiveRestore : Archive}
                onClick={() => onToggleArchive?.(goal)}
                disabled={disabled}
              >
                {isArchived ? 'Restore' : 'Archive'}
              </Button>
            )}
            <div className="ml-auto flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Pencil}
                onClick={() => onEdit?.(goal)}
                disabled={disabled}
                aria-label={`Edit goal: ${goal.title}`}
              />
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                icon={Trash2}
                onClick={() => onDelete?.(goal)}
                disabled={disabled}
                aria-label={`Delete goal: ${goal.title}`}
                className="hover:text-red-300"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}