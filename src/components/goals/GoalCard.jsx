import { Check, Pencil, Trash2 } from 'lucide-react';
import GoalMeter from '../dashboard/GoalMeter';
import { formatDuration } from '../../utils/date';

const metricLabels = {
  focusMin: 'Focus time',
  tasksCompleted: 'Tasks completed',
  sessions: 'Focus sessions',
};

export default function GoalCard({ goal, progress, category, onEdit, onDelete }) {
  const unit = goal.metric === 'focusMin' ? 'min' : 'count';
  const periodLabel = goal.period === 'daily' ? 'Daily' : 'Weekly';
  const isMet = progress.pct >= 100;
  const accent = isMet ? 'var(--rest)' : category?.color || 'var(--goal)';

  return (
    <article
      className={`goal-card ${isMet ? 'is-met' : ''}`}
      style={{ '--goal-accent': accent }}
    >
      <div className="goal-card-head">
        <div>
          <div className="goal-card-badges">
            <span className="goal-kind">
              <i
                className="dot"
                style={{ background: category?.color || 'var(--goal)' }}
              />
              {metricLabels[goal.metric] || 'Goal'} · {periodLabel}
            </span>
            {isMet ? (
              <span className="goal-met-badge">
                <Check size={11} strokeWidth={2.5} />
                Met
              </span>
            ) : null}
          </div>
          <h3>{category?.name || 'All categories'}</h3>
        </div>
        <div className="goal-card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onEdit}
            aria-label="Edit goal"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onDelete}
            aria-label="Delete goal"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <GoalMeter
        label={goal.period === 'daily' ? 'Today' : 'This week'}
        current={progress.current}
        target={progress.target}
        unit={unit}
      />

      <p className="muted goal-note">
        {progress.remaining > 0
          ? `${
              unit === 'min'
                ? formatDuration(progress.remaining)
                : Math.round(progress.remaining)
            } remaining ${goal.period === 'daily' ? 'today' : 'this week'}.`
          : 'Goal met. Keep the pace.'}
      </p>
    </article>
  );
}
