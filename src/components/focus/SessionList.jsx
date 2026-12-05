import {
  formatDuration,
  formatTime,
  relativeDayLabel,
} from '../../utils/date';
import EmptyState from '../common/EmptyState';

export default function SessionList({ sessions, categories, tasks, limit = 8 }) {
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );
  const taskMap = new Map(tasks.map((task) => [task.id, task.title]));

  const rows = sessions
    .slice()
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
    .slice(0, limit);

  if (!rows.length) {
    return (
      <EmptyState title="No sessions yet">
        Start a focus block and it will appear here with its duration and
        category.
      </EmptyState>
    );
  }

  return (
    <ul className="session-list">
      {rows.map((session) => {
        const category = categoryMap.get(session.categoryId);
        return (
          <li className="session-row" key={session.id}>
            <div className="session-when">
              <span className="num">{formatTime(session.startedAt)}</span>
              <span className="muted">{relativeDayLabel(session.date)}</span>
            </div>
            <div className="session-what">
              <strong>
                {session.taskId
                  ? taskMap.get(session.taskId) || 'Untitled task'
                  : 'Open focus'}
              </strong>
              <span className="muted session-meta">
                <i
                  className="dot"
                  style={{ background: category?.color || 'var(--rule-strong)' }}
                />
                {category?.name || 'Uncategorised'}
                {session.distractions?.length
                  ? ` · ${session.distractions.length} distraction${
                      session.distractions.length === 1 ? '' : 's'
                    }`
                  : ''}
              </span>
            </div>
            <div className="session-how">
              <span className="num">
                {formatDuration((session.actualSec || 0) / 60)}
              </span>
              <span className="muted">
                {session.completed ? 'completed' : 'ended early'}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
