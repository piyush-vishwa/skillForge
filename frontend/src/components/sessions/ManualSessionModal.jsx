import { useEffect, useId, useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth.js';
import { createManualSession } from '../../services/sessionService.js';
import { addDaysToKey, todayKey } from '../../utils/dates.js';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters.js';
import { notifyRewards } from '../../utils/xp.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/input.jsx';
import Modal from '../ui/Modal.jsx';
import Select from '../ui/Select.jsx';
import Textarea from '../ui/Textarea.jsx';

const MAX_BACKDATE_DAYS = 365;
const MAX_MINUTES = 12 * 60;

const emptyForm = (today, topic) => ({
  topic: topic || '',
  date: today,
  hours: '0',
  minutes: '30',
  notes: '',
});

// Log study time done away from the timer.
//   <ManualSessionModal open={open} onClose={close} topics={topics} onSaved={reload} />
// Shows its own success toast and reward toasts. `onSaved` receives
// { session, rewards }: use it to reload data and call refreshUser().
// Manual entries are self-reported, so the server limits them (1 minute to
// 12 hours per entry, 24 hours per day, no future dates).
export default function ManualSessionModal({ open, onClose, topics = [], defaultTopic = '', onSaved }) {
  const { user } = useAuth();
  const formId = useId();
  const today = todayKey(user?.timezone);

  const [form, setForm] = useState(() => emptyForm(today, defaultTopic));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm(todayKey(user?.timezone), defaultTopic));
    setErrors({});
    setFormError(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] || previous.duration ? { ...previous, [field]: undefined, duration: undefined } : previous
    );
  };

  const totalMinutes = (Number(form.hours) || 0) * 60 + (Number(form.minutes) || 0);
  const minDate = addDaysToKey(today, -MAX_BACKDATE_DAYS);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const found = {};
    if (!topics.some((topic) => topic.id === form.topic)) found.topic = 'Choose a topic';
    if (!form.date) found.date = 'Date is required';
    else if (form.date > today) found.date = 'Date cannot be in the future';
    else if (form.date < minDate) found.date = 'Date cannot be more than a year ago';

    const hours = Number(form.hours);
    const minutes = Number(form.minutes);
    if (
      !Number.isFinite(hours) || !Number.isFinite(minutes) ||
      hours < 0 || minutes < 0 || minutes > 59
    ) {
      found.duration = 'Enter hours (0 or more) and minutes (0 to 59)';
    } else if (totalMinutes < 1) {
      found.duration = 'Duration must be at least 1 minute';
    } else if (totalMinutes > MAX_MINUTES) {
      found.duration = 'A single entry cannot be more than 12 hours';
    }

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFormError(null);

    try {
      const result = await createManualSession({
        topic: form.topic,
        durationMinutes: totalMinutes,
        date: form.date,
        notes: form.notes.trim() || undefined,
      });
      toast.success('Study time logged');
      notifyRewards(result.rewards);
      onSaved?.(result);
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (fieldErrors.durationMinutes) {
        fieldErrors.duration = fieldErrors.durationMinutes;
        delete fieldErrors.durationMinutes;
      }
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSaving(false);
    }
  };

  const topicOptions = topics.map((topic) => ({ value: topic.id, label: topic.name }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title="Log study time"
      description="Add study time you did without the timer."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            Save time
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {formError}
          </p>
        )}

        <Select
          label="Topic"
          required
          value={form.topic}
          onChange={set('topic')}
          error={errors.topic}
          options={topicOptions}
          placeholder="Choose a topic"
        />

        <Input
          label="Date"
          required
          type="date"
          min={minDate}
          max={today}
          value={form.date}
          onChange={set('date')}
          error={errors.date}
        />

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">
            Duration<span className="ml-0.5 text-red-400" aria-hidden="true">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <Input
              aria-label="Hours"
              type="number"
              inputMode="numeric"
              min="0"
              max="12"
              step="1"
              value={form.hours}
              onChange={set('hours')}
              rightElement={<span className="pr-1 text-xs text-slate-500">h</span>}
            />
            <Input
              aria-label="Minutes"
              type="number"
              inputMode="numeric"
              min="0"
              max="59"
              step="1"
              value={form.minutes}
              onChange={set('minutes')}
              rightElement={<span className="pr-1 text-xs text-slate-500">min</span>}
            />
          </div>
          {errors.duration ? (
            <p role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.duration}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">Between 1 minute and 12 hours.</p>
          )}
        </fieldset>

        <Textarea
          label="Notes"
          rows={3}
          value={form.notes}
          onChange={set('notes')}
          error={errors.notes}
          maxLength={500}
          showCount
          placeholder="What did you study? (optional)"
        />

        <p className="rounded-xl border border-line bg-navy-900/60 px-3.5 py-2.5 text-xs text-slate-400">
          Manual entries count toward your streak and earn XP. They are marked as manual in your history.
        </p>
      </form>
    </Modal>
  );
}