import { useEffect, useId, useState } from 'react';
import toast from 'react-hot-toast';
import { createNote, updateNote } from '../../services/noteService.js';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters.js';
import { notifyRewards } from '../../utils/xp.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/input.jsx';
import Modal from '../ui/Modal.jsx';
import Select from '../ui/Select.jsx';
import Textarea from '../ui/Textarea.jsx';

const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 30;

const idOf = (ref) => {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return ref.id || ref._id || '';
};

// "React, hooks,, REACT" -> ['react', 'hooks']
const parseTags = (text) => [
  ...new Set(
    text
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean)
  ),
];

const formFromNote = (note, defaultTopic) => ({
  title: note?.title || '',
  content: note?.content || '',
  topic: note ? idOf(note.topic) : defaultTopic || '',
  tags: note?.tags?.join(', ') || '',
  pinned: Boolean(note?.pinned),
});

// Create or edit a note.
//   <NoteFormModal open={open} onClose={close} note={editing} topics={topics} onSaved={reload} />
// `note` must be a FULL note (with `content`), not the dashboard preview.
// `note` is null when creating; `defaultTopic` preselects a topic id then.
// `onSaved` receives { note, rewards }.
export default function NoteFormModal({
  open,
  onClose,
  note = null,
  topics = [],
  defaultTopic = '',
  onSaved,
}) {
  const formId = useId();
  const isEdit = Boolean(note);

  const [form, setForm] = useState(() => formFromNote(null, defaultTopic));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(formFromNote(note, defaultTopic));
    setErrors({});
    setFormError(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, note]);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const title = form.title.trim();
    const tags = parseTags(form.tags);
    const found = {};

    if (!title) found.title = 'Title is required';
    else if (title.length > 120) found.title = 'Title must be at most 120 characters';
    if (form.content.length > 10000) found.content = 'Content must be at most 10000 characters';
    if (tags.length > MAX_TAGS) found.tags = `A note can have at most ${MAX_TAGS} tags`;
    else if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
      found.tags = `Each tag must be at most ${MAX_TAG_LENGTH} characters`;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title,
      content: form.content.trim(),
      topic: form.topic,
      tags,
      pinned: form.pinned,
    };

    setSaving(true);
    setFormError(null);

    try {
      const result = isEdit ? await updateNote(note.id, payload) : await createNote(payload);
      toast.success(isEdit ? 'Note updated' : 'Note saved');
      notifyRewards(result.rewards);
      onSaved?.(result);
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      // The API reports a bad tag as "tags[0]"; show it under the tags field.
      const tagKey = Object.keys(fieldErrors).find((key) => key.startsWith('tags'));
      if (tagKey && !fieldErrors.tags) fieldErrors.tags = fieldErrors[tagKey];
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSaving(false);
    }
  };

  const topicOptions = topics.map((topic) => ({ value: topic.id, label: topic.name }));
  const currentTopicId = idOf(note?.topic);
  if (currentTopicId && !topicOptions.some((option) => option.value === currentTopicId)) {
    topicOptions.push({ value: currentTopicId, label: note.topic.name || 'Current topic' });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      dismissible={!saving}
      title={isEdit ? 'Edit note' : 'New note'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEdit ? 'Save changes' : 'Save note'}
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
          placeholder="e.g. useEffect cleanup"
        />

        <Textarea
          label="Content"
          rows={8}
          value={form.content}
          onChange={set('content')}
          error={errors.content}
          maxLength={10000}
          showCount
          placeholder="What did you learn?"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Topic"
            value={form.topic}
            onChange={set('topic')}
            error={errors.topic}
            options={topicOptions}
            placeholder="No topic"
          />
          <Input
            label="Tags"
            value={form.tags}
            onChange={set('tags')}
            error={errors.tags}
            placeholder="hooks, performance"
            hint={`Separate with commas (up to ${MAX_TAGS}).`}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={form.pinned}
            onChange={(event) => setForm((previous) => ({ ...previous, pinned: event.target.checked }))}
            className="h-4 w-4 rounded accent-accent-500"
          />
          Pin this note to the top
        </label>
      </form>
    </Modal>
  );
}