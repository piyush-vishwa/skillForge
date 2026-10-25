import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Target } from 'lucide-react';
import GoalCard from '../components/goals/GoalCard.jsx';
import GoalFormModal from '../components/goals/GoalFormModal.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Select from '../components/ui/Select.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as goalService from '../services/goalService.js';
import * as topicService from '../services/topicService.js';
import { GOAL_TYPE_OPTIONS } from '../utils/constants.js';
import { getErrorMessage } from '../utils/formatters.js';
import { notifyRewards } from '../utils/xp.js';

const STATUS_TABS = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
  { value: '', label: 'All' },
];

export default function GoalsPage() {
  const { refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = searchParams.get('focus');

  // A focused goal may be completed or archived, so search everything then.
  const [status, setStatus] = useState(focusId ? '' : 'active');
  const [type, setType] = useState('');

  const goals = useFetch(() => goalService.listGoals({ status, type }), [status, type]);
  const topics = useFetch(() => topicService.listTopics(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [goalToDelete, setGoalToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // Remove ?focus= once the highlight has been seen.
  useEffect(() => {
    if (!focusId || !goals.data) return undefined;
    const timer = setTimeout(() => setSearchParams({}, { replace: true }), 4000);
    return () => clearTimeout(timer);
  }, [focusId, goals.data, setSearchParams]);

  const list = goals.data || [];
  const hasFilters = status !== 'active' || type !== '';

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (goal) => {
    setEditing(goal);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  // Runs one request for one goal. On failure it shows the error and reloads
  // the list, because the goal may have been changed from another device.
  const runForGoal = async (goal, action) => {
    setBusyId(goal.id);
    try {
      return await action();
    } catch (error) {
      toast.error(getErrorMessage(error));
      goals.reload({ silent: true });
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (goal) => {
    const result = await runForGoal(goal, () => goalService.completeGoal(goal.id));
    if (!result) return;
    toast.success('Goal completed');
    notifyRewards(result.rewards);
    refreshUser();
    goals.reload({ silent: true });
  };

  const handleToggleArchive = async (goal) => {
    const next = goal.status === 'archived' ? 'active' : 'archived';
    const result = await runForGoal(goal, () => goalService.updateGoal(goal.id, { status: next }));
    if (!result) return;
    toast.success(next === 'archived' ? 'Goal archived' : 'Goal restored');
    goals.reload({ silent: true });
  };

  // GoalCard shows its own loading state for this one.
  const handleQuantity = async (goal, value) => {
    try {
      await goalService.updateGoalQuantity(goal.id, value);
      toast.success('Progress updated');
      goals.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      goals.reload({ silent: true });
    }
  };

  const confirmDelete = async () => {
    if (!goalToDelete || deleting) return;
    setDeleting(true);
    try {
      await goalService.deleteGoal(goalToDelete.id);
      toast.success('Goal deleted');
      setGoalToDelete(null);
      goals.reload({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Goals"
        description="Hour goals are measured automatically from your study sessions."
        actions={
          <Button icon={Plus} onClick={openNew}>
            New goal
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div role="group" aria-label="Filter by status" className="inline-flex rounded-xl border border-line bg-navy-900 p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatus(tab.value)}
              aria-pressed={status === tab.value}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                status === tab.value
                  ? 'bg-accent-500/20 text-white ring-1 ring-inset ring-accent-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Select
          aria-label="Filter by type"
          value={type}
          onChange={(event) => setType(event.target.value)}
          options={GOAL_TYPE_OPTIONS}
          placeholder="All types"
          containerClassName="w-44"
        />
      </div>

      {goals.loading && !goals.data && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <SkeletonCard key={index} lines={4} />
          ))}
        </div>
      )}

      {goals.error && !goals.data && (
        <div className="card">
          <ErrorState message={goals.error} onRetry={() => goals.reload()} />
        </div>
      )}

      {goals.data && list.length === 0 && (
        <div className="card">
          {hasFilters ? (
            <EmptyState
              icon={Target}
              title="No goals match these filters"
              description="Try another status or type."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStatus('');
                    setType('');
                  }}
                >
                  Show all goals
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Target}
              title="No active goals"
              description="Create a goal, like 8 hours of React.js this week, and track it from your real study time."
              action={
                <Button icon={Plus} onClick={openNew}>
                  Create your first goal
                </Button>
              }
            />
          )}
        </div>
      )}

      {list.length > 0 && (
        <div className={`grid gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${goals.loading ? 'opacity-60' : ''}`}>
          {list.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              highlighted={goal.id === focusId}
              busy={busyId === goal.id}
              onEdit={openEdit}
              onDelete={setGoalToDelete}
              onComplete={handleComplete}
              onToggleArchive={handleToggleArchive}
              onUpdateQuantity={handleQuantity}
            />
          ))}
        </div>
      )}

      <GoalFormModal
        open={modalOpen}
        onClose={closeModal}
        goal={editing}
        topics={topics.data || []}
        onSaved={() => goals.reload({ silent: true })}
      />

      <ConfirmDialog
        open={Boolean(goalToDelete)}
        title="Delete this goal?"
        message={goalToDelete ? `"${goalToDelete.title}" will be permanently deleted. XP you already earned is kept.` : ''}
        confirmLabel="Delete goal"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setGoalToDelete(null)}
      />
    </div>
  );
}