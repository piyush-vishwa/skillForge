import { useState } from 'react';
import toast from 'react-hot-toast';
import { Award, Clock, Flame, Save, User, Zap } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Input from '../components/ui/input.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as authService from '../services/authService.js';
import * as dashboardService from '../services/dashboardService.js';
import { formatDate } from '../utils/dates.js';
import { formatHours, formatNumber, getErrorMessage, getFieldErrors, getInitials, pluralize } from '../utils/formatters.js';

function StatTile({ icon: Icon, label, value, note, loading, unavailable }) {
  return (
    <div className="rounded-xl border border-line bg-navy-900/60 p-4">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Icon size={14} className="text-accent-300" aria-hidden="true" />
        {label}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-20" />
      ) : (
        <>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">{unavailable ? '-' : value}</p>
          {note && !unavailable && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
        </>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const stats = useFetch(() => dashboardService.getStats(), []);

  const [form, setForm] = useState(() => ({ name: user?.name || '', bio: user?.bio || '' }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const dirty = form.name.trim() !== user.name || form.bio.trim() !== (user.bio || '');
  const level = user.level;
  const data = stats.data;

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
    if (!name) found.name = 'Name is required';
    else if (name.length < 2 || name.length > 60) found.name = 'Name must be between 2 and 60 characters';
    if (form.bio.length > 200) found.bio = 'Bio must be at most 200 characters';
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const result = await authService.updateProfile({ name, bio: form.bio.trim() });
      setUser(result.user);
      setForm({ name: result.user.name, bio: result.user.bio || '' });
      toast.success('Profile updated');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Profile" description="Your account and learning summary." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <div className="flex flex-col items-center text-center">
              <span
                className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-accent-600 to-accent-400 text-2xl font-bold text-white shadow-glow"
                aria-hidden="true"
              >
                {getInitials(user.name)}
              </span>
              <h2 className="mt-4 break-words text-lg font-semibold text-white">{user.name}</h2>
              <p className="break-all text-sm text-slate-400">{user.email}</p>
              {user.bio && <p className="mt-3 text-sm text-slate-300">{user.bio}</p>}
            </div>

            {level && (
              <div className="mt-6 border-t border-line pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Level {level.level} · {level.title}
                  </p>
                  <span className="text-xs tabular-nums text-accent-300">{level.percent}%</span>
                </div>
                <ProgressBar
                  value={level.percent}
                  label="Progress to next level"
                  valueLabel={`${formatNumber(level.totalXp)} / ${formatNumber(level.nextLevelXp)} XP`}
                />
              </div>
            )}

            <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Member since</dt>
                <dd className="text-slate-200">{formatDate(user.createdAt, user.timezone)}</dd>
              </div>
              {user.lastLoginAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Last sign-in</dt>
                  <dd className="text-slate-200">{formatDate(user.lastLoginAt, user.timezone)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Timezone</dt>
                <dd className="text-right text-slate-200">{user.timezone.replace(/_/g, ' ')}</dd>
              </div>
            </dl>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Edit profile" icon={User}>
            <form onSubmit={handleSubmit} noValidate className="max-w-lg space-y-4">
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
                maxLength={60}
                autoComplete="name"
                disabled={saving}
              />

              <Input
                label="Email"
                value={user.email}
                readOnly
                disabled
                hint="Your email is your login and cannot be changed here."
              />

              <Textarea
                label="Bio"
                rows={3}
                value={form.bio}
                onChange={set('bio')}
                error={errors.bio}
                maxLength={200}
                showCount
                placeholder="What are you learning right now? (optional)"
                disabled={saving}
              />

              <Button type="submit" icon={Save} loading={saving} disabled={!dirty}>
                Save profile
              </Button>
            </form>
          </Card>

          <Card title="Learning summary" icon={Zap}>
            {stats.error && !data ? (
              <ErrorState compact message={stats.error} onRetry={() => stats.reload()} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <StatTile
                  icon={Zap}
                  label="Total XP"
                  value={data ? formatNumber(data.xp.totalXp) : ''}
                  note={data ? `Level ${data.xp.level}` : ''}
                  loading={stats.loading && !data}
                />
                <StatTile
                  icon={Flame}
                  label="Best streak"
                  value={data ? pluralize(data.streak.best, 'day') : ''}
                  note={data ? `Current: ${pluralize(data.streak.current, 'day')}` : ''}
                  loading={stats.loading && !data}
                />
                <StatTile
                  icon={Clock}
                  label="Total study time"
                  value={data ? formatHours(data.totals.hours) : ''}
                  note={data ? pluralize(data.totals.sessions, 'session') : ''}
                  loading={stats.loading && !data}
                />
                <StatTile
                  icon={Award}
                  label="Badges"
                  value={data ? `${data.badges.unlocked} / ${data.badges.total}` : ''}
                  loading={stats.loading && !data}
                />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}