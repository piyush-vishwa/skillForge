import { useState } from 'react';
import toast from 'react-hot-toast';
import { Flame, Target, Trophy, Zap } from 'lucide-react';
import AchievementsCard from '../components/dashboard/AchievementsCard.jsx';
import LearningProgressChart from '../components/dashboard/LearningProgressChart.jsx';
import QuickNotesCard from '../components/dashboard/QuickNotesCard.jsx';
import RecentTopicsCard from '../components/dashboard/RecentTopicsCard.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import StreakCard from '../components/dashboard/StreakCard.jsx';
import WeeklyTargetsCard from '../components/dashboard/WeeklyTargetsCard.jsx';
import NoteFormModal from '../components/notes/NoteFormModal.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as achievementService from '../services/achievementService.js';
import * as dashboardService from '../services/dashboardService.js';
import * as noteService from '../services/noteService.js';
import * as topicService from '../services/topicService.js';
import { formatHours, formatNumber, getErrorMessage, pluralize } from '../utils/formatters.js';
import { notifyRewards } from '../utils/xp.js';

function xpDescription(xp) {
  if (!xp) return '';
  const parts = [`Level ${xp.level} ${xp.title}`];
  if (xp.weeklyXp > 0) {
    parts.push(`+${formatNumber(xp.weeklyXp)} XP this week`);
    // A comparison is only shown when last week had XP to compare with.
    if (xp.hasLastWeekData) {
      const sign = xp.weeklyChange >= 0 ? '+' : '';
      parts.push(`${sign}${formatNumber(xp.weeklyChange)} vs last week`);
    }
  } else {
    parts.push('No XP earned this week yet');
  }
  return parts.join(' · ');
}

function streakDescription(streak) {
  if (!streak) return '';
  if (streak.current === 0) return 'Study 10 minutes today to start a streak.';
  const best = streak.best > streak.current ? ` Best: ${pluralize(streak.best, 'day')}.` : ' This is your best streak!';
  return streak.studiedToday ? `Studied today. Keep it up!${best}` : `Study today to keep it going.${best}`;
}

function weeklyGoalDescription(goal) {
  if (!goal) return '';
  if (goal.isTargetMet) return 'Weekly goal reached. Great work!';
  return `${formatHours(Math.max(0, goal.targetHours - goal.hours))} to go this week`;
}

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();

  const stats = useFetch(() => dashboardService.getStats(), []);
  const streak = useFetch(() => dashboardService.getStreak(), []);
  const targets = useFetch(() => dashboardService.getWeeklyTargets(), []);
  const recentTopics = useFetch(() => dashboardService.getRecentTopics(4), []);
  const recentNotes = useFetch(() => dashboardService.getRecentNotes(4), []);
  const topics = useFetch(() => topicService.listTopics(), []);

  // Check real activity once, unlock anything earned, then list the badges.
  const achievements = useFetch(async () => {
    try {
      const { newAchievements } = await achievementService.evaluateAchievements();
      if (newAchievements?.length) {
        notifyRewards({ xpAwarded: 0, newAchievements });
        refreshUser();
      }
    } catch {
      // Listing still works if the check fails; the list is the source of truth.
    }
    return achievementService.listAchievements();
  }, []);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const afterNoteChange = () => {
    recentNotes.reload({ silent: true });
    achievements.reload({ silent: true });
    refreshUser();
  };

  const openNewNote = () => {
    setEditingNote(null);
    setNoteModalOpen(true);
  };

  // Dashboard notes only have a preview, so the full note is loaded first.
  const openEditNote = async (note) => {
    try {
      const { note: full } = await noteService.getNote(note.id);
      setEditingNote(full);
      setNoteModalOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const closeNoteModal = () => {
    setNoteModalOpen(false);
    setEditingNote(null);
  };

  const confirmDelete = async () => {
    if (!noteToDelete || deleting) return;
    setDeleting(true);
    try {
      await noteService.deleteNote(noteToDelete.id);
      toast.success('Note deleted');
      setNoteToDelete(null);
      recentNotes.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const data = stats.data;
  const statsFailed = Boolean(stats.error) && !data;

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, <span className="gradient-text">{user?.name}</span>!
          </h1>
          <p className="mt-1 text-sm text-slate-400">Keep learning, keep growing. You've got this!</p>
        </div>
        <Button to="/progress" icon={Zap}>
          Start studying
        </Button>
      </div>

      {statsFailed && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <span>{stats.error}</span>
          <Button size="sm" variant="secondary" onClick={() => stats.reload()}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Zap}
          tone="violet"
          label="Total XP"
          value={data ? formatNumber(data.xp.totalXp) : ''}
          description={xpDescription(data?.xp)}
          progress={data?.xp.percent}
          loading={stats.loading && !data}
          unavailable={statsFailed}
        />
        <StatCard
          icon={Flame}
          tone="orange"
          label="Study Streak"
          value={data ? data.streak.current : ''}
          suffix={data ? (data.streak.current === 1 ? 'day' : 'days') : undefined}
          description={streakDescription(data?.streak)}
          loading={stats.loading && !data}
          unavailable={statsFailed}
        />
        <StatCard
          icon={Target}
          tone="green"
          label="Weekly Goal"
          value={data ? formatHours(data.weeklyGoal.hours) : ''}
          suffix={data ? `/ ${formatHours(data.weeklyGoal.targetHours)}` : undefined}
          description={weeklyGoalDescription(data?.weeklyGoal)}
          progress={data?.weeklyGoal.percent}
          to="/goals"
          loading={stats.loading && !data}
          unavailable={statsFailed}
        />
        <StatCard
          icon={Trophy}
          tone="blue"
          label="Badges Earned"
          value={data ? data.badges.unlocked : ''}
          suffix={data ? `/ ${data.badges.total}` : undefined}
          description={
            data
              ? data.badges.total === 0
                ? 'No badges are available yet.'
                : 'View all your achievements'
              : ''
          }
          to="/achievements"
          loading={stats.loading && !data}
          unavailable={statsFailed}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LearningProgressChart />
        </div>
        <StreakCard
          streak={streak.data}
          loading={streak.loading}
          error={streak.error}
          onRetry={() => streak.reload()}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <WeeklyTargetsCard
          data={targets.data}
          loading={targets.loading}
          error={targets.error}
          onRetry={() => targets.reload()}
        />
        <RecentTopicsCard
          topics={recentTopics.data}
          loading={recentTopics.loading}
          error={recentTopics.error}
          onRetry={() => recentTopics.reload()}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <AchievementsCard
          achievements={achievements.data?.items}
          meta={achievements.data?.meta}
          loading={achievements.loading}
          error={achievements.error}
          onRetry={() => achievements.reload()}
        />
        <QuickNotesCard
          notes={recentNotes.data}
          loading={recentNotes.loading}
          error={recentNotes.error}
          onRetry={() => recentNotes.reload()}
          onAdd={openNewNote}
          onEdit={openEditNote}
          onDelete={setNoteToDelete}
        />
      </div>

      <NoteFormModal
        open={noteModalOpen}
        onClose={closeNoteModal}
        note={editingNote}
        topics={topics.data || []}
        onSaved={afterNoteChange}
      />

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        title="Delete this note?"
        message={noteToDelete ? `"${noteToDelete.title}" will be permanently deleted.` : ''}
        confirmLabel="Delete note"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}