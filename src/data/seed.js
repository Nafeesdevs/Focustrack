import { addDays, startOfDay, toDateKey } from '../utils/date';
import { defaultCategories, defaultSettings } from '../store/defaults';

export function seedState() {
  const now = new Date();
  const today = startOfDay(now);
  const todayKey = toDateKey(now);
  const categories = defaultCategories.map((category) => ({ ...category }));

  const at = (daysAgo, hour, minute = 0) => {
    const date = addDays(today, -daysAgo);
    date.setHours(hour, minute, 0, 0);
    return date;
  };
  const iso = (daysAgo, hour, minute = 0) => at(daysAgo, hour, minute).toISOString();
  const keyIn = (days) => toDateKey(addDays(today, days));

  const tasks = [
    {
      id: 'task-brief',
      title: 'Draft project brief',
      description: 'Outline the scope, audience, and success criteria for the new landing page.',
      categoryId: 'cat-work',
      priority: 'high',
      dueDate: todayKey,
      estimateMin: 45,
      status: 'in_progress',
      createdAt: iso(2, 9, 15),
      completedAt: null,
    },
    {
      id: 'task-reading',
      title: 'Read Chapter 6',
      description: 'Take notes on the section on state machines.',
      categoryId: 'cat-study',
      priority: 'medium',
      dueDate: todayKey,
      estimateMin: 30,
      status: 'todo',
      createdAt: iso(1, 18, 40),
      completedAt: null,
    },
    {
      id: 'task-invoice',
      title: 'Invoice follow-up',
      description: 'Send the overdue invoice reminder to the studio.',
      categoryId: 'cat-admin',
      priority: 'high',
      dueDate: todayKey,
      estimateMin: 15,
      status: 'todo',
      createdAt: iso(3, 11, 5),
      completedAt: null,
    },
    {
      id: 'task-portfolio',
      title: 'Portfolio case study',
      description: 'Write the process section and choose four screenshots.',
      categoryId: 'cat-work',
      priority: 'medium',
      dueDate: keyIn(1),
      estimateMin: 90,
      status: 'todo',
      createdAt: iso(4, 14, 20),
      completedAt: null,
    },
    {
      id: 'task-physics',
      title: 'Physics problem set',
      description: 'Problems 4 to 12. Show the working for each answer.',
      categoryId: 'cat-study',
      priority: 'high',
      dueDate: keyIn(-1),
      estimateMin: 60,
      status: 'in_progress',
      createdAt: iso(6, 10, 0),
      completedAt: null,
    },
    {
      id: 'task-review',
      title: 'Weekly review',
      description: 'Close loops, plan next week, and clean the task list.',
      categoryId: 'cat-admin',
      priority: 'low',
      dueDate: keyIn(3),
      estimateMin: 30,
      status: 'todo',
      createdAt: iso(5, 16, 30),
      completedAt: null,
    },
    {
      id: 'task-reading-list',
      title: 'Update reading list',
      description: 'Add the three articles saved last week.',
      categoryId: 'cat-personal',
      priority: 'low',
      dueDate: keyIn(5),
      estimateMin: 20,
      status: 'todo',
      createdAt: iso(7, 19, 10),
      completedAt: null,
    },
    {
      id: 'task-standup',
      title: 'Team stand-up notes',
      description: 'Share the notes and the two blockers.',
      categoryId: 'cat-work',
      priority: 'medium',
      dueDate: todayKey,
      estimateMin: 20,
      status: 'completed',
      createdAt: iso(1, 8, 30),
      completedAt: new Date(
        Math.min(now.getTime() - 5 * 60000, at(0, 9, 10).getTime()),
      ).toISOString(),
    },
    {
      id: 'task-inbox',
      title: 'Inbox zero',
      description: 'Archive, reply, or schedule everything.',
      categoryId: 'cat-admin',
      priority: 'low',
      dueDate: keyIn(-1),
      estimateMin: 25,
      status: 'completed',
      createdAt: iso(2, 8, 0),
      completedAt: iso(1, 17, 5),
    },
  ];

  const sessions = [];
  const trackedByTask = new Map();

  for (let dayOffset = 1; dayOffset <= 98; dayOffset += 1) {
    if (dayOffset % 9 === 0) continue;
    const day = addDays(today, -dayOffset);
    const dateKey = toDateKey(day);
    const count = 2 + (dayOffset % 3);

    for (let index = 0; index < count; index += 1) {
      const startHour = 8 + index * 2 + (dayOffset % 2);
      const startMinute = (dayOffset * 7 + index * 11) % 50;
      if (startHour >= 20) continue;

      const category = categories[(dayOffset + index) % categories.length];
      const duration = [25, 45, 50, 90][(dayOffset + index) % 4];
      const task =
        tasks.find((candidate) => {
          if (
            candidate.categoryId !== category.id ||
            candidate.status === 'completed'
          ) {
            return false;
          }
          const tracked = trackedByTask.get(candidate.id) || 0;
          return tracked + duration <= candidate.estimateMin * 2;
        }) || null;
      if (task) {
        trackedByTask.set(
          task.id,
          (trackedByTask.get(task.id) || 0) + duration,
        );
      }
      const start = at(dayOffset, startHour, startMinute);
      const end = new Date(start.getTime() + duration * 60000);

      sessions.push({
        id: `sess-${dayOffset}-${index}`,
        taskId: task?.id || null,
        categoryId: category.id,
        type: 'focus',
        date: dateKey,
        startedAt: start.toISOString(),
        endedAt: end.toISOString(),
        plannedMin: duration,
        actualSec: duration * 60,
        completed: true,
        distractions: Array.from({ length: (dayOffset + index) % 3 }, (_, offset) => ({
          at: new Date(start.getTime() + (offset + 1) * 8 * 60000).toISOString(),
          type: ['phone', 'person', 'notification'][(dayOffset + offset) % 3],
        })),
        note: dayOffset % 5 === 0 ? 'Good block. Kept the tab closed.' : '',
        quality: 3 + ((dayOffset + index) % 3),
      });
    }
  }

  const todayCandidates = [
    {
      hour: 8,
      minute: 30,
      duration: 50,
      categoryId: 'cat-work',
      taskId: 'task-brief',
    },
    {
      hour: 10,
      minute: 45,
      duration: 45,
      categoryId: 'cat-study',
      taskId: 'task-reading',
    },
    {
      hour: 14,
      minute: 0,
      duration: 50,
      categoryId: 'cat-work',
      taskId: 'task-brief',
    },
  ];

  let todaySessionCount = 0;
  todayCandidates.forEach((candidate, index) => {
    const start = new Date(now);
    start.setHours(candidate.hour, candidate.minute, 0, 0);
    const end = new Date(start.getTime() + candidate.duration * 60000);
    if (end >= now) return;

    sessions.push({
      id: `sess-today-${index}`,
      taskId: candidate.taskId,
      categoryId: candidate.categoryId,
      type: 'focus',
      date: todayKey,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      plannedMin: candidate.duration,
      actualSec: candidate.duration * 60,
      completed: true,
      distractions:
        index === 1
          ? [{ at: new Date(start.getTime() + 12 * 60000).toISOString(), type: 'phone' }]
          : [],
      note: index === 0 ? 'Started before opening the inbox.' : '',
      quality: 4,
    });
    todaySessionCount += 1;
  });

  const elapsedSec = Math.floor((now.getTime() - today.getTime()) / 1000);
  if (todaySessionCount === 0 && elapsedSec >= 30) {
    const duration = Math.max(1, Math.min(25, Math.floor(elapsedSec / 60)));
    const end = new Date(now.getTime() - 1000);
    const start = new Date(
      Math.max(today.getTime(), end.getTime() - duration * 60000),
    );
    const actualSec = Math.max(
      30,
      Math.round((end.getTime() - start.getTime()) / 1000),
    );
    sessions.push({
      id: 'sess-today-fallback',
      taskId: 'task-brief',
      categoryId: 'cat-work',
      type: 'focus',
      date: todayKey,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      plannedMin: duration,
      actualSec,
      completed: true,
      distractions: [],
      note: 'First block of the day.',
      quality: 4,
    });
  }

  const goals = [
    {
      id: 'goal-daily-focus',
      metric: 'focusMin',
      period: 'daily',
      target: 180,
      categoryId: null,
      createdAt: iso(14, 8, 0),
    },
    {
      id: 'goal-weekly-focus',
      metric: 'focusMin',
      period: 'weekly',
      target: 900,
      categoryId: null,
      createdAt: iso(14, 8, 2),
    },
    {
      id: 'goal-daily-tasks',
      metric: 'tasksCompleted',
      period: 'daily',
      target: 4,
      categoryId: null,
      createdAt: iso(10, 8, 0),
    },
    {
      id: 'goal-weekly-sessions',
      metric: 'sessions',
      period: 'weekly',
      target: 20,
      categoryId: null,
      createdAt: iso(10, 8, 5),
    },
  ];

  return {
    version: 1,
    categories,
    tasks,
    sessions,
    goals,
    settings: { ...defaultSettings },
  };
}
