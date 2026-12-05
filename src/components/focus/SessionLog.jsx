import { Pencil, Trash2 } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import {
  formatDateKey,
  formatDuration,
  formatTime,
} from '../../utils/date';

export default function SessionLog({
  sessions,
  categories,
  tasks,
  onEdit,
  onDelete,
  onAdd,
  limit,
}) {
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );
  const taskMap = new Map(tasks.map((task) => [task.id, task.title]));

  const sorted = sessions
    .slice()
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  const rows = typeof limit === 'number' ? sorted.slice(0, limit) : sorted;

  if (!sorted.length) {
    return (
      <EmptyState
        title="No sessions recorded"
        action={
          <button type="button" className="btn btn-sm" onClick={onAdd}>
            Add a session
          </button>
        }
      >
        Run the timer, or add a block you tracked elsewhere. Both land here.
      </EmptyState>
    );
  }

  return (
    <>
      <div className="session-log">
        <div className="log-head" aria-hidden="true">
          <span>Date</span>
          <span>Session</span>
          <span>Category</span>
          <span>Length</span>
          <span>Quality</span>
          <span />
        </div>

        {rows.map((session) => {
          const category = categoryMap.get(session.categoryId);
          const distractions = session.distractions?.length || 0;
          return (
            <div className="log-row" key={session.id}>
              <div className="log-when">
                <span className="num">
                  {formatDateKey(session.date, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
                <span className="muted">{formatTime(session.startedAt)}</span>
              </div>

              <div className="log-what">
                <strong>
                  {session.taskId
                    ? taskMap.get(session.taskId) || 'Deleted task'
                    : 'Open focus'}
                </strong>
                <span className="muted log-note">
                  {session.note ||
                    (distractions
                      ? `${distractions} distraction${
                          distractions === 1 ? '' : 's'
                        }`
                      : 'No note')}
                </span>
              </div>

              <span className="log-cat">
                <i
                  className="dot"
                  style={{ background: category?.color || 'var(--rule-strong)' }}
                />
                {category?.name || 'Uncategorised'}
              </span>

              <span className="num log-len">
                {formatDuration((session.actualSec || 0) / 60)}
                {!session.completed ? (
                  <span className="muted"> · early</span>
                ) : null}
              </span>

              <span className="num log-quality">
                {session.quality ? `${session.quality}/5` : '—'}
              </span>

              <div className="log-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => onEdit(session)}
                  aria-label="Edit session"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => onDelete(session)}
                  aria-label="Delete session"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {typeof limit === 'number' && sorted.length > limit ? (
        <p className="log-more muted">
          Showing {limit} of {sorted.length} sessions.
        </p>
      ) : null}
    </>
  );
}
