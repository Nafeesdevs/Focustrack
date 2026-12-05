import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Plus, Target } from 'lucide-react';
import { useApp } from '../store/AppProvider';
import { useToast } from '../context/ToastProvider';
import GoalCard from '../components/goals/GoalCard';
import GoalForm from '../components/goals/GoalForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { getGoalProgress } from '../utils/stats';

export default function Goals() {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const newParam = searchParams.get('new');

  useEffect(() => {
    if (newParam !== '1') return;
    setEditing(null);
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [newParam]);

  const categoryMap = new Map(
    state.categories.map((category) => [category.id, category]),
  );
  const goals = state.goals.map((goal) => ({
    ...goal,
    progress: getGoalProgress(goal, state),
  }));
  const met = goals.filter((goal) => goal.progress.pct >= 100).length;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const saveGoal = (payload) => {
    if (editing) {
      dispatch({ type: 'UPDATE_GOAL', goal: payload });
      push('Goal updated.', 'success');
    } else {
      dispatch({ type: 'ADD_GOAL', goal: payload });
      push('Goal added.', 'success');
    }
    setFormOpen(false);
    setEditing(null);
  };

  const deleteGoal = () => {
    if (!deleting) return;
    dispatch({ type: 'DELETE_GOAL', id: deleting.id });
    push('Goal deleted.', 'success');
    setDeleting(null);
  };

  return (
    <div className="page-stack">
      <div className="toolbar">
        <div className="goal-summary">
          <div className="goal-stat">
            <strong className="num">{goals.length}</strong>
            <span className="muted">active goals</span>
          </div>
          <div className="goal-stat">
            <strong className="num">{met}</strong>
            <span className="muted">met this period</span>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={16} />
          New goal
        </button>
      </div>

      {goals.length ? (
        <div className="goal-grid">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              progress={goal.progress}
              category={categoryMap.get(goal.categoryId)}
              onEdit={() => {
                setEditing(goal);
                setFormOpen(true);
              }}
              onDelete={() => setDeleting(goal)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No goals yet"
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
              <Plus size={14} />
              Set a goal
            </button>
          }
        >
          A daily focus target and a weekly ceiling are enough to start.
        </EmptyState>
      )}

      <GoalForm
        open={formOpen}
        goal={editing}
        categories={state.categories}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={saveGoal}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this goal?"
        message={
          deleting
            ? 'Progress is calculated from your sessions, so deleting the goal will not remove any tracked time.'
            : ''
        }
        confirmLabel="Delete goal"
        onConfirm={deleteGoal}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
