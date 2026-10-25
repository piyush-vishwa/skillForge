import { useEffect, useId, useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth.js';
import { createGoal, updateGoal } from '../../services/goalService.js';
import { GOAL_TYPE_OPTIONS, PRIORITY_OPTIONS, TARGET_TYPE_OPTIONS } from '../../utils/constants.js';
import { todayKey } from '../../utils/dates.js';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/input.jsx';
import Modal from '../ui/Modal.jsx';
import Select from '../ui/Select.jsx';
import Textarea from '../ui/Textarea.jsx';

const idOf = (ref) => {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return ref.id || ref._id || '';
};

const emptyForm = (today) => ({
  title: '',
  description: '',
  topic: '',
  type: 'one_time',
  targetType: 'hours',
  targetValue: '',
  unit: '',
  currentQuantity: '0',
  startDate: today,
  dueDate: '',
  priority: 'medium',
});

const formFromGoal = (goal) => ({
  title: goal.title || '',
  description: goal.description || '',
  topic: idOf(goal.topic),
  type: goal.type || 'one_time',
  targetType: goal.targetType || 'hours',
  targetValue: String(goal.targetValue ?? ''),
  unit: goal.unit || '',
  currentQuantity: String(goal.currentQuantity ?? 0),
  startDate: goal.startDate || '',
  dueDate: goal.dueDate || '',
  priority: goal.priority || 'medium',
});

// Mirrors the backend rules (validators/goalValidators.js and
// controllers/goalController.js). The server still has the final say.
const validate = (form, locked) => {
  const errors = {};
  const title = form.title.trim();

  if (!title) errors.title = 'Title is required';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters';
  if (form.description.length > 500) errors.description = 'Description must be at most 500 characters';

  if (locked) return errors;

  const target = Number(form.targetValue);
  if (form.targetValue === '' || !Number.isFinite(target)) {
    errors.targetValue = 'Enter a target';
  } else if (target < 0.25) {
    errors.targetValue = 'Target must be at least 0.25';
  } else if (target > 10000) {
    errors.targetValue = 'Target is too large';
  } else if (form.targetType === 'hours' && form.type === 'daily' && target > 24) {
    errors.targetValue = 'A daily goal cannot be more than 24 hours';
  } else if (form.targetType === 'hours' && form.type === 'weekly' && target > 168) {
    errors.targetValue = 'A weekly goal cannot be more than 168 hours';
  }

  if (form.targetType === 'quantity') {
    const current = Number(form.currentQuantity);
    if (form.currentQuantity === '' || !Number.isFinite(current) || current < 0) {
      errors.currentQuantity = 'Enter 0 or more';
    }
    if (form.unit.trim().length > 20) errors.unit = 'Unit must be at most 20 characters';
  }

  if (!form.startDate) errors.startDate = 'Start date is required';
  if (form.type === 'one_time' && form.dueDate && form.startDate && form.dueDate < form.startDate) {
    errors.dueDate = 'Due date cannot be before the start date';
  }

  return errors;
};

// Create or edit a goal.
//   <GoalFormModal open={open} onClose={close} goal={editing} topics={topics} onSaved={reload} />
// `goal` is null when creating. `onSaved` receives the API result ({ goal }).
export default function GoalFormModal({ open, onClose, goal = null, topics = [], onSaved }) {
  const { user } = useAuth();
  const formId = useId();
  const isEdit = Boolean(goal);
  const locked = goal?.status === 'completed';
  const today = todayKey(user?.timezone);

  const [form, setForm] = useState(() => emptyForm(today));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(goal ? formFromGoal(goal) : emptyForm(todayKey(user?.timezone)));
    setErrors({});
    setFormError(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, goal]);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const setTargetType = (event) => {
    const targetType = event.target.value;
    setForm((previous) => ({
      ...previous,
      targetType,
      // Quantity goals cannot reset daily or weekly, so they are one-time.
      type: targetType === 'quantity' ? 'one_time' : previous.type,
    }));
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const found = validate(form, locked);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
    };

    if (!locked) {
      Object.assign(payload, {
        topic: form.topic,
        type: form.type,
        targetType: form.targetType,
        targetValue: Number(form.targetValue),
        startDate: form.startDate,
        dueDate: form.type === 'one_time' ? form.dueDate : '',
      });
      if (form.targetType === 'quantity') {
        payload.unit = form.unit.trim();
        payload.currentQuantity = Number(form.currentQuantity) || 0;
      }
    }

    setSaving(true);
    setFormError(null);

    try {
      const result = isEdit ? await updateGoal(goal.id, payload) : await createGoal(payload);
      toast.success(isEdit ? 'Goal updated' : 'Goal created');
      onSaved?.(result);
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSaving(false);
    }
  };

  const isQuantity = form.targetType === 'quantity';
  const topicOptions = topics.map((topic) => ({ value: topic.id, label: topic.name }));
  const currentTopicId = idOf(goal?.topic);
  if (currentTopicId && !topicOptions.some((option) => option.value === currentTopicId)) {
    topicOptions.push({ value: currentTopicId, label: goal.topic.name || 'Current topic' });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      dismissible={!saving}
      title={isEdit ? 'Edit goal' : 'New goal'}
      description={
        locked
          ? 'This goal is completed. You can only change its title, description and priority.'
          : 'Hour goals are measured automatically from your study sessions.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEdit ? 'Save changes' : 'Create goal'}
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

        <Input
          label="Title"
          required
          value={form.title}
          onChange={set('title')}
          error={errors.title}
          maxLength={120}
          placeholder="e.g. Finish the React course"
        />

        <Textarea
          label="Description"
          rows={3}
          value={form.description}
          onChange={set('description')}
          error={errors.description}
          maxLength={500}
          showCount
          placeholder="Optional details about this goal"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Topic"
            value={form.topic}
            onChange={set('topic')}
            error={errors.topic}
            options={topicOptions}
            placeholder="All topics"
            disabled={locked}
            hint="Hour goals count only study time on this topic."
          />
          <Select
            label="Priority"
            value={form.priority}
            onChange={set('priority')}
            error={errors.priority}
            options={PRIORITY_OPTIONS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Target type"
            value={form.targetType}
            onChange={setTargetType}
            error={errors.targetType}
            options={TARGET_TYPE_OPTIONS}
            disabled={locked}
          />
          <Select
            label="Repeats"
            value={isQuantity ? 'one_time' : form.type}
            onChange={set('type')}
            error={errors.type}
            options={GOAL_TYPE_OPTIONS}
            disabled={locked || isQuantity}
            hint={isQuantity ? 'Quantity goals are always one-time.' : undefined}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={isQuantity ? 'Target amount' : 'Target hours'}
            required
            type="number"
            inputMode="decimal"
            min="0.25"
            step="0.25"
            value={form.targetValue}
            onChange={set('targetValue')}
            error={errors.targetValue}
            disabled={locked}
            placeholder={isQuantity ? '10' : '5'}
          />
          {isQuantity && (
            <Input
              label="Unit"
              value={form.unit}
              onChange={set('unit')}
              error={errors.unit}
              maxLength={20}
              disabled={locked}
              placeholder="chapters, problems..."
            />
          )}
        </div>

        {isQuantity && !locked && (
          <Input
            label="Completed so far"
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={form.currentQuantity}
            onChange={set('currentQuantity')}
            error={errors.currentQuantity}
            hint="Quantity progress is self-reported. You can update it later from the goal card."
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            required
            type="date"
            value={form.startDate}
            onChange={set('startDate')}
            error={errors.startDate}
            disabled={locked}
          />
          {form.type === 'one_time' && !isQuantity ? (
            <Input
              label="Due date"
              type="date"
              min={form.startDate || undefined}
              value={form.dueDate}
              onChange={set('dueDate')}
              error={errors.dueDate}
              disabled={locked}
              hint="Optional"
            />
          ) : null}
          {isQuantity && (
            <Input
              label="Due date"
              type="date"
              min={form.startDate || undefined}
              value={form.dueDate}
              onChange={set('dueDate')}
              error={errors.dueDate}
              disabled={locked}
              hint="Optional"
            />
          )}
        </div>

        {!locked && form.type !== 'one_time' && (
          <p className="rounded-xl border border-line bg-navy-900/60 px-3.5 py-2.5 text-xs text-slate-400">
            {form.type === 'daily'
              ? 'A daily goal measures your study time today and starts again tomorrow.'
              : 'A weekly goal measures your study time from Monday to Sunday and starts again each week.'}
          </p>
        )}
      </form>
    </Modal>
  );
}