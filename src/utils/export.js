import { toDateKey } from './date';

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJSON(state) {
  download(
    `focustrack-backup-${toDateKey()}.json`,
    JSON.stringify({ version: 1, data: state }, null, 2),
    'application/json',
  );
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function exportCSV(state) {
  const categories = new Map(state.categories.map((category) => [category.id, category.name]));
  const tasks = new Map(state.tasks.map((task) => [task.id, task.title]));
  const rows = [
    ['Date', 'Started', 'Ended', 'Task', 'Category', 'Minutes', 'Completed', 'Quality', 'Note'],
    ...state.sessions
      .slice()
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
      .map((session) => [
        session.date,
        session.startedAt,
        session.endedAt,
        session.taskId ? tasks.get(session.taskId) || '' : '',
        categories.get(session.categoryId) || '',
        Math.round((session.actualSec || 0) / 60),
        session.completed ? 'yes' : 'no',
        session.quality || '',
        session.note || '',
      ]),
  ];

  download(
    `focustrack-sessions-${toDateKey()}.csv`,
    rows.map((row) => row.map(csvCell).join(',')).join('\n'),
    'text/csv;charset=utf-8',
  );
}

export function validateImport(payload) {
  const data = payload?.version === 1 && payload?.data ? payload.data : payload;
  if (!data || typeof data !== 'object') return null;
  if (
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.sessions) ||
    !Array.isArray(data.goals) ||
    !Array.isArray(data.categories) ||
    !data.settings
  ) {
    return null;
  }
  return data;
}
