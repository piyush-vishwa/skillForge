import { useEffect, useId, useState } from 'react';
import toast from 'react-hot-toast';
import { createTopic, updateTopic } from '../../services/topicService.js';
import { TOPIC_COLORS } from '../../utils/constants.js';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters.js';
import { notifyRewards } from '../../utils/xp.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/input.jsx';
import Modal from '../ui/Modal.jsx';
import Textarea from '../ui/Textarea.jsx';

const emptyForm = () => ({
  name: '',
  category: '',
  description: '',
  color: TOPIC_COLORS[0],
  progress: 0,
});

const formFromTopic = (topic) => ({
  name: topic.name || '',
  category: topic.category || '',
  description: topic.description || '',
  color: topic.color || TOPIC_COLORS[0],
  progress: topic.progress ?? 0,
});

// Create or edit a learning topic.
//   <TopicFormModal open={open} onClose={close} topic={editing} onSaved={reload} />
// `topic` is null when creating. `onSaved` receives { topic, rewards }.
export default function TopicFormModal({ open, onClose, topic = null, onSaved }) {
  const formId = useId();
  const isEdit = Boolean(topic);

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(topic ? formFromTopic(topic) : emptyForm());
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, topic]);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const name = form.name.trim();
    const found = {};
    if (!name) found.name = 'Topic name is required';
    else if (name.length > 80) found.name = 'Topic name must be at most 80 characters';
    if (form.category.trim().length > 40) found.category = 'Category must be at most 40 characters';
    if (form.description.length > 300) found.description = 'Description must be at most 300 characters';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name,
      category: form.category.trim() || 'General',
      description: form.description.trim(),
      color: form.color,
      progress: Number(form.progress),
    };

    setSaving(true);
    setFormError(null);

    try {
      const result = isEdit ? await updateTopic(topic.id, payload) : await createTopic(payload);
      toast.success(isEdit ? 'Topic updated' : 'Topic created');
      notifyRewards(result.rewards);
      onSaved?.(result);
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      // 409: another topic already uses this name.
      if (error?.response?.status === 409) fieldErrors.name = getErrorMessage(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSaving(false);
    }
  };

  const colors = TOPIC_COLORS.includes(form.color) ? TOPIC_COLORS : [form.color, ...TOPIC_COLORS];

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title={isEdit ? 'Edit topic' : 'New topic'}
      description="Topics are the subjects you study. Study sessions are logged against a topic."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEdit ? 'Save changes' : 'Create topic'}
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
          label="Name"
          required
          value={form.name}
          onChange={set('name')}
          error={errors.name}
          maxLength={80}
          placeholder="e.g. React.js"
        />

        <Input
          label="Category"
          value={form.category}
          onChange={set('category')}
          error={errors.category}
          maxLength={40}
          placeholder="e.g. Frontend"
          hint="Optional. Defaults to General."
        />

        <Textarea
          label="Description"
          rows={3}
          value={form.description}
          onChange={set('description')}
          error={errors.description}
          maxLength={300}
          showCount
          placeholder="What do you want to learn?"
        />

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">Color</legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((color) => {
              const selected = form.color === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((previous) => ({ ...previous, color }))}
                  aria-pressed={selected}
                  aria-label={`Color ${color}`}
                  className={`h-8 w-8 rounded-full transition ${
                    selected ? 'ring-2 ring-white ring-offset-2 ring-offset-navy-800' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              );
            })}
          </div>
          {errors.color && (
            <p role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.color}
            </p>
          )}
        </fieldset>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor={`${formId}-progress`} className="text-sm font-medium text-slate-200">
              Progress
            </label>
            <span className="text-sm font-semibold tabular-nums text-accent-300">{form.progress}%</span>
          </div>
          <input
            id={`${formId}-progress`}
            type="range"
            min="0"
            max="100"
            step="1"
            value={form.progress}
            onChange={set('progress')}
            className="h-2 w-full cursor-pointer accent-accent-500"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Your own estimate of how much you have learned. At 100% the topic is marked completed.
          </p>
          {errors.progress && (
            <p role="alert" className="mt-1 text-xs text-red-400">
              {errors.progress}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}