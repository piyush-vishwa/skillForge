import { useId, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, Check, Eye, EyeOff, Globe, KeyRound, Lock, Palette, Save, Target } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Input from '../components/ui/input.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Select from '../components/ui/Select.jsx';
import useAuth from '../hooks/useAuth.js';
import * as authService from '../services/authService.js';
import * as settingsService from '../services/settingsService.js';
import { ACCENT_OPTIONS, TIMEZONES } from '../utils/constants.js';
import { detectTimezone } from '../utils/dates.js';
import { getErrorMessage, getFieldErrors } from '../utils/formatters.js';

// Same rules as backend/validators/authValidators.js.
const PASSWORD_RULES = [
  { label: '8 to 72 characters', test: (value) => value.length >= 8 && value.length <= 72 },
  { label: 'At least one letter', test: (value) => /[A-Za-z]/.test(value) },
  { label: 'At least one number', test: (value) => /\d/.test(value) },
];

const formFromUser = (user) => ({
  weeklyGoalHours: String(user.weeklyGoalHours ?? 10),
  timezone: user.timezone || 'Asia/Kolkata',
  accent: user.preferences?.accent || 'violet',
  showQuote: user.preferences?.showQuote !== false,
  notificationsEnabled: user.preferences?.notificationsEnabled !== false,
});

function Toggle({ checked, onChange, label, description }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-sm font-medium text-white">
          {label}
        </label>
        {description && <p className="mt-0.5 text-xs text-slate-400">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? 'bg-accent-500' : 'bg-navy-600'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

function PreferencesForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => formFromUser(user));
  const [saved, setSaved] = useState(() => formFromUser(user));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const browserTimezone = useMemo(() => detectTimezone(), []);

  const timezoneOptions = useMemo(() => {
    const all = [...new Set([saved.timezone, browserTimezone, ...TIMEZONES])];
    return all.map((zone) => ({ value: zone, label: zone.replace(/_/g, ' ') }));
  }, [saved.timezone, browserTimezone]);

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  const update = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const hours = Number(form.weeklyGoalHours);
    const found = {};
    if (form.weeklyGoalHours === '' || !Number.isFinite(hours)) {
      found.weeklyGoalHours = 'Enter your weekly goal in hours';
    } else if (hours < 1 || hours > 100) {
      found.weeklyGoalHours = 'Weekly goal must be between 1 and 100 hours';
    }
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const result = await settingsService.updateSettings({
        weeklyGoalHours: hours,
        timezone: form.timezone,
        preferences: {
          accent: form.accent,
          showQuote: form.showQuote,
          notificationsEnabled: form.notificationsEnabled,
        },
      });
      setUser(result.user);
      const next = formFromUser(result.user);
      setForm(next);
      setSaved(next);
      toast.success('Settings saved');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      const handled = ['weeklyGoalHours', 'timezone'].some((key) => fieldErrors[key]);
      if (!handled) setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const timezoneChanged = form.timezone !== saved.timezone;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {formError}
        </p>
      )}

      <Card title="Study goal" subtitle="Used by the Weekly Goal card and the On Target badge" icon={Target}>
        <Input
          label="Weekly study goal (hours)"
          type="number"
          inputMode="decimal"
          min="1"
          max="100"
          step="0.5"
          value={form.weeklyGoalHours}
          onChange={(event) => update('weeklyGoalHours', event.target.value)}
          error={errors.weeklyGoalHours}
          containerClassName="max-w-xs"
          hint="Between 1 and 100 hours per week."
        />
      </Card>

      <Card title="Timezone" subtitle="Decides when your study day starts and ends" icon={Globe}>
        <div className="max-w-sm space-y-3">
          <Select
            label="Timezone"
            value={form.timezone}
            onChange={(event) => update('timezone', event.target.value)}
            error={errors.timezone}
            options={timezoneOptions}
          />
          {browserTimezone !== form.timezone && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => update('timezone', browserTimezone)}
            >
              Use browser timezone ({browserTimezone.replace(/_/g, ' ')})
            </Button>
          )}
        </div>
        {timezoneChanged && (
          <p className="mt-4 rounded-xl border border-line bg-navy-900/60 px-3.5 py-2.5 text-xs text-slate-400">
            A new timezone applies to new activity only. Sessions you already saved keep the study date they were
            recorded with, so your past streak does not change.
          </p>
        )}
      </Card>

      <Card title="Appearance" subtitle="Accent color for buttons, charts and highlights" icon={Palette}>
        <div role="radiogroup" aria-label="Accent color" className="flex flex-wrap gap-3">
          {ACCENT_OPTIONS.map((option) => {
            const selected = form.accent === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => update('accent', option.value)}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                  selected
                    ? 'border-accent-500/60 bg-accent-500/15 text-white'
                    : 'border-line bg-navy-900 text-slate-300 hover:border-accent-500/40 hover:text-white'
                }`}
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full"
                  style={{ backgroundColor: option.swatch }}
                  aria-hidden="true"
                >
                  {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                </span>
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="mt-5">
          <Toggle
            checked={form.showQuote}
            onChange={(value) => update('showQuote', value)}
            label="Show the daily quote"
            description="Displays a motivational quote at the bottom of the sidebar."
          />
        </div>
        <p className="mt-4 text-xs text-slate-500">The accent color changes after you save.</p>
      </Card>

      <Card title="Notifications" subtitle="Achievements, level-ups and streak milestones" icon={Bell}>
        <Toggle
          checked={form.notificationsEnabled}
          onChange={(value) => update('notificationsEnabled', value)}
          label="Show notifications"
          description="When off, the bell stays empty. Notifications are still recorded in the background."
        />
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" icon={Save} loading={saving} disabled={!dirty}>
          Save settings
        </Button>
        {dirty && !saving && (
          <Button variant="ghost" onClick={() => { setForm(saved); setErrors({}); setFormError(null); }}>
            Discard changes
          </Button>
        )}
        {!dirty && <span className="text-xs text-slate-500">No unsaved changes</span>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const { setUser } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Current password is required';
    if (!form.newPassword) found.newPassword = 'New password is required';
    else if (PASSWORD_RULES.some((rule) => !rule.test(form.newPassword))) {
      found.newPassword = 'Password does not meet all the requirements below';
    } else if (form.newPassword === form.currentPassword) {
      found.newPassword = 'New password must be different from the current password';
    }
    if (!form.confirm) found.confirm = 'Please confirm your new password';
    else if (form.confirm !== form.newPassword) found.confirm = 'Passwords do not match';

    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const data = await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setUser(data.user);
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed. Other devices were signed out.');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggle = (
    <button
      type="button"
      onClick={() => setShowPasswords((value) => !value)}
      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
      aria-pressed={showPasswords}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-navy-700 hover:text-white"
    >
      {showPasswords ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
    </button>
  );

  return (
    <Card title="Password" subtitle="Changing it signs you out on your other devices" icon={KeyRound}>
      <form onSubmit={handleSubmit} noValidate className="max-w-sm space-y-4">
        {formError && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {formError}
          </p>
        )}

        <Input
          label="Current password"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="current-password"
          icon={Lock}
          value={form.currentPassword}
          onChange={set('currentPassword')}
          error={errors.currentPassword}
          disabled={saving}
          rightElement={toggle}
        />

        <div>
          <Input
            label="New password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            icon={Lock}
            value={form.newPassword}
            onChange={set('newPassword')}
            error={errors.newPassword}
            maxLength={72}
            disabled={saving}
          />
          <ul className="mt-2.5 space-y-1" aria-label="Password requirements">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(form.newPassword);
              return (
                <li key={rule.label} className={`flex items-center gap-2 text-xs ${met ? 'text-emerald-300' : 'text-slate-500'}`}>
                  <Check size={13} className={met ? '' : 'opacity-30'} aria-hidden="true" />
                  {rule.label}
                  <span className="sr-only">{met ? ' (met)' : ' (not met yet)'}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <Input
          label="Confirm new password"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="new-password"
          icon={Lock}
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          maxLength={72}
          disabled={saving}
        />

        <Button type="submit" variant="secondary" icon={KeyRound} loading={saving}>
          Change password
        </Button>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" description="Your study goal, timezone, appearance and security." />
      <div className="max-w-3xl space-y-6">
        <PreferencesForm />
        <PasswordForm />
      </div>
    </div>
  );
}