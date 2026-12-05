import { Check, Pencil, Play, RotateCcw, Trash2 } from 'lucide-react';
import { formatDuration, formatShortDate, toDateKey } from '../../utils/date';
import { getTaskTrackedMinutes } from '../../utils/stats';

const priorityLabels = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export default function TaskCard({
  task,
  category,
  sessions,
  onEdit,
  onDelete,
  onStatus,
  onFocus,
}) {
  const tracked = getTaskTrackedMinutes(sessions, task.id);
  const overdue =
    task.status !== 'completed' &&
    task.dueDate &&
    task.dueDate < toDateKey(new Date());

  return (
    <article
      className={`task-card ${task.status === 'completed' ? 'is-completed' : ''}`}
      style={{ '--task-accent': category?.color || 'var(--primary)' }}
    >
      <div className="task-card-head">
        <h3>{task.title}</h3>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onDelete}
          aria-label={`Delete ${task.title}`}
        >
          <Trash2 size={15} />
        </button>
      </div>

      {task.description ? <p className="task-desc">{task.description}</p> : null}

      <div className="task-meta">
        <span className="task-cat">
          <i
            className="dot"
            style={{ background: category?.color || 'var(--rule-strong)' }}
          />
          {category?.name || 'No category'}
        </span>
        <span className={`priority-pill priority-${task.priority}`}>
          {priorityLabels[task.priority] || 'Medium'}
        </span>
        {task.dueDate ? (
          <span className={overdue ? 'overdue' : ''}>
            {overdue ? 'Overdue · ' : ''}
            {formatShortDate(task.dueDate)}
          </span>
        ) : null}
        <span className="num">
          {formatDuration(tracked)} / {formatDuration(task.estimateMin)}
        </span>
      </div>

      <div className="task-card-actions">
        {task.status !== 'completed' ? (
          <button
            type="button"
            className="btn btn-sm task-btn-focus"
            onClick={onFocus}
          >
            <Play size={14} />
            Focus
          </button>
        ) : null}

        {task.status === 'todo' ? (
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onStatus('in_progress')}
            >
              Start
            </button>
            <button
              type="button"
              className="btn btn-sm task-btn-done"
              onClick={() => onStatus('completed')}
            >
              <Check size={14} />
              Done
            </button>
          </>
        ) : null}

        {task.status === 'in_progress' ? (
          <button
            type="button"
            className="btn btn-sm task-btn-done"
            onClick={() => onStatus('completed')}
          >
            <Check size={14} />
            Done
          </button>
        ) : null}

        {task.status === 'completed' ? (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onStatus('todo')}
          >
            <RotateCcw size={14} />
            Reopen
          </button>
        ) : null}

        <button type="button" className="btn btn-sm btn-ghost" onClick={onEdit}>
          <Pencil size={14} />
          Edit
        </button>
      </div>
    </article>
  );
}
