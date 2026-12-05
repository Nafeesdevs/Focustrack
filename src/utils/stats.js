import {
  addDays,
  addMonths,
  daysBetween,
  eachDay,
  endOfMonth,
  formatWeekday,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from './date';

export const sessionMinutes = (session) => (session.actualSec || 0) / 60;

export function sessionsInRange(sessions, startKey, endKey) {
  return sessions.filter((session) => session.date >= startKey && session.date < endKey);
}

export function focusMinutes(sessions, startKey, endKey) {
  return sessionsInRange(sessions, startKey, endKey).reduce(
    (sum, session) => sum + sessionMinutes(session),
    0,
  );
}

export function getDayStats(state, dateKey = toDateKey()) {
  const daySessions = state.sessions.filter((session) => session.date === dateKey);
  const focusMin = daySessions.reduce((sum, session) => sum + sessionMinutes(session), 0);
  const tasksDue = state.tasks.filter((task) => task.dueDate === dateKey);
  const completedToday = state.tasks.filter(
    (task) => task.completedAt && toDateKey(task.completedAt) === dateKey,
  );

  return {
    daySessions,
    focusMin,
    sessionCount: daySessions.length,
    tasksDue,
    completedToday,
    distractions: daySessions.reduce(
      (sum, session) => sum + (session.distractions?.length || 0),
      0,
    ),
  };
}

export function getDailyFocusGoal(goals) {
  return (
    goals.find(
      (goal) => goal.metric === 'focusMin' && goal.period === 'daily' && !goal.categoryId,
    ) || null
  );
}

export function getStreak(state) {
  const goal = getDailyFocusGoal(state.goals);
  if (!goal || goal.target <= 0) return 0;

  const minutesByDate = new Map();
  state.sessions.forEach((session) => {
    minutesByDate.set(
      session.date,
      (minutesByDate.get(session.date) || 0) + sessionMinutes(session),
    );
  });

  let cursor = new Date();
  if ((minutesByDate.get(toDateKey(cursor)) || 0) < goal.target) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (streak < 365) {
    const key = toDateKey(cursor);
    if ((minutesByDate.get(key) || 0) >= goal.target) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getWeekSeries(sessions, weekStart) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    const key = toDateKey(date);
    const minutes = sessions
      .filter((session) => session.date === key)
      .reduce((sum, session) => sum + sessionMinutes(session), 0);
    return { date: key, label: formatWeekday(date), minutes };
  });
}

export function getCategorySplit(sessions, categories, startKey, endKey) {
  const totals = new Map();
  sessionsInRange(sessions, startKey, endKey).forEach((session) => {
    totals.set(
      session.categoryId,
      (totals.get(session.categoryId) || 0) + sessionMinutes(session),
    );
  });

  return categories
    .map((category) => ({ ...category, minutes: totals.get(category.id) || 0 }))
    .filter((category) => category.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

export function getGoalProgress(goal, state, now = new Date()) {
  const weekStart = startOfWeek(now, state.settings.weekStartsOn);
  const start = goal.period === 'weekly' ? weekStart : startOfDay(now);
  const end = goal.period === 'weekly' ? addDays(weekStart, 7) : addDays(startOfDay(now), 1);
  const startKey = toDateKey(start);
  const endKey = toDateKey(end);

  let current = 0;

  if (goal.metric === 'focusMin') {
    current = focusMinutes(
      state.sessions.filter(
        (session) => !goal.categoryId || session.categoryId === goal.categoryId,
      ),
      startKey,
      endKey,
    );
  } else if (goal.metric === 'sessions') {
    current = state.sessions.filter(
      (session) =>
        session.date >= startKey &&
        session.date < endKey &&
        (!goal.categoryId || session.categoryId === goal.categoryId),
    ).length;
  } else if (goal.metric === 'tasksCompleted') {
    current = state.tasks.filter((task) => {
      if (!task.completedAt) return false;
      const completedKey = toDateKey(task.completedAt);
      return (
        completedKey >= startKey &&
        completedKey < endKey &&
        (!goal.categoryId || task.categoryId === goal.categoryId)
      );
    }).length;
  }

  const target = Math.max(0, Number(goal.target) || 0);
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;

  return {
    current,
    target,
    pct,
    remaining: Math.max(0, target - current),
  };
}

export function getTaskTrackedMinutes(sessions, taskId) {
  return sessions
    .filter((session) => session.taskId === taskId)
    .reduce((sum, session) => sum + sessionMinutes(session), 0);
}

export function getProductivityScore(state, dateKey = toDateKey()) {
  const day = getDayStats(state, dateKey);
  const goal = getDailyFocusGoal(state.goals);
  const taskRate = day.tasksDue.length
    ? (day.tasksDue.filter((task) => task.status === 'completed').length /
        day.tasksDue.length) *
      100
    : 0;
  const focusRate = goal?.target ? Math.min(100, (day.focusMin / goal.target) * 100) : 0;
  return Math.round(taskRate * 0.6 + focusRate * 0.4);
}

export function getRange(filter, weekStartsOn = 1, now = new Date()) {
  const today = startOfDay(now);
  let start;
  let end;
  let label;

  switch (filter) {
    case 'today':
      start = today;
      end = addDays(today, 1);
      label = 'Today';
      break;
    case 'lastWeek':
      start = addDays(startOfWeek(today, weekStartsOn), -7);
      end = addDays(start, 7);
      label = 'Last week';
      break;
    case 'thisMonth':
      start = startOfMonth(today);
      end = endOfMonth(today);
      label = 'This month';
      break;
    case 'lastMonth':
      start = startOfMonth(addMonths(today, -1));
      end = startOfMonth(today);
      label = 'Last month';
      break;
    case 'thisWeek':
    default:
      start = startOfWeek(today, weekStartsOn);
      end = addDays(start, 7);
      label = 'This week';
      break;
  }

  return {
    start,
    end,
    startKey: toDateKey(start),
    endKey: toDateKey(end),
    label,
    days: daysBetween(start, end),
  };
}

export function getRangeDays(range) {
  return eachDay(range.start, range.end).map((date) => {
    const key = toDateKey(date);
    return {
      date: key,
      label:
        range.days <= 7
          ? formatWeekday(date)
          : new Date(date).toLocaleDateString('en-GB', { day: 'numeric' }),
    };
  });
}

export function getTaskMetrics(tasks, startKey, endKey) {
  const relevant = tasks.filter(
    (task) => task.dueDate && task.dueDate >= startKey && task.dueDate < endKey,
  );
  const completed = relevant.filter((task) => task.status === 'completed');
  const pending = relevant.filter((task) => task.status !== 'completed');
  const overdue = tasks.filter(
    (task) =>
      task.status !== 'completed' &&
      task.dueDate &&
      task.dueDate < toDateKey(new Date()),
  );

  return {
    total: relevant.length,
    completed: completed.length,
    pending: pending.length,
    overdue: overdue.length,
    rate: relevant.length ? (completed.length / relevant.length) * 100 : 0,
  };
}
