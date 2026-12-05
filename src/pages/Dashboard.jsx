import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Play,
  Plus,
} from 'lucide-react';
import { useApp } from '../store/AppProvider';
import { useTimer } from '../context/TimerProvider';
import { useToast } from '../context/ToastProvider';
import DayRuler from '../components/dashboard/DayRuler';
import WeekChart from '../components/dashboard/WeekChart';
import EmptyState from '../components/common/EmptyState';
import ProgressRing from '../components/common/ProgressRing';
import { useCountUp } from '../hooks/useCountUp';
import {
  addDays,
  formatClock,
  formatDate,
  formatDuration,
  formatTime,
  relativeDayLabel,
  startOfWeek,
  toDateKey,
} from '../utils/date';
import {
  getCategorySplit,
  getDailyFocusGoal,
  getDayStats,
  getGoalProgress,
  getProductivityScore,
  getRange,
  getRangeDays,
  getStreak,
  getWeekSeries,
  sessionMinutes,
} from '../utils/stats';

const priorityOrder = { high: 0, medium: 1, low: 2 };

export default function Dashboard() {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const timer = useTimer();
  const [range, setRange] = useState('week');
  const now = new Date();
  const todayKey = toDateKey(now);
  const yesterdayKey = toDateKey(addDays(now, -1));
  const stats = getDayStats(state, todayKey);
  const yesterday = getDayStats(state, yesterdayKey);
  const dailyGoal = getDailyFocusGoal(state.goals);
  const goalProgress = dailyGoal ? getGoalProgress(dailyGoal, state) : null;
  const streak = getStreak(state);
  const score = getProductivityScore(state, todayKey);

  const weekStart = startOfWeek(now, state.settings.weekStartsOn);
  const weekSeries = getWeekSeries(state.sessions, weekStart);
  const weekTotal = weekSeries.reduce((sum, day) => sum + day.minutes, 0);
  const previousWeekTotal = getWeekSeries(
    state.sessions,
    addDays(weekStart, -7),
  ).reduce((sum, day) => sum + day.minutes, 0);
  const weekDelta = weekTotal - previousWeekTotal;
  const weekDeltaPct =
    previousWeekTotal > 0 ? Math.round((weekDelta / previousWeekTotal) * 100) : 0;

  const monthRange = getRange('thisMonth', state.settings.weekStartsOn, now);
  const monthSeries = getRangeDays(monthRange)
    .filter((day) => day.date <= todayKey)
    .map((day) => ({
      date: day.date,
      label: day.label,
      minutes: state.sessions
        .filter((session) => session.date === day.date)
        .reduce((sum, session) => sum + sessionMinutes(session), 0),
    }));

  const activeSeries = range === 'week' ? weekSeries : monthSeries;
  const activeTotal = activeSeries.reduce((sum, day) => sum + day.minutes, 0);
  const activeAverage = activeTotal / Math.max(1, activeSeries.length);
  const activeBest = activeSeries.reduce(
    (best, day) => (day.minutes > best.minutes ? day : best),
    activeSeries[0] || { label: '—', minutes: 0 },
  );
  const activeSessionCount =
    range === 'week'
      ? state.sessions.filter(
          (session) =>
            session.date >= toDateKey(weekStart) &&
            session.date < toDateKey(addDays(weekStart, 7)),
        ).length
      : state.sessions.filter(
          (session) =>
            session.date >= monthRange.startKey && session.date <= todayKey,
        ).length;

  const weekSplit = getCategorySplit(
    state.sessions,
    state.categories,
    toDateKey(weekStart),
    toDateKey(addDays(weekStart, 7)),
  );

  const todayTasks = state.tasks
    .filter((task) => task.dueDate === todayKey && task.status !== 'completed')
    .sort(
      (a, b) =>
        (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1) ||
        a.title.localeCompare(b.title),
    );
  const todayDue = state.tasks.filter((task) => task.dueDate === todayKey);
  const completedDue = todayDue.filter((task) => task.status === 'completed');
  const completedToday = state.tasks.filter(
    (task) => task.completedAt && toDateKey(task.completedAt) === todayKey,
  );
  const categoryMap = new Map(
    state.categories.map((category) => [category.id, category]),
  );
  const taskMap = new Map(state.tasks.map((task) => [task.id, task]));
  const activeTimerTask = state.tasks.find((task) => task.id === timer.taskId);
  const nextTask = todayTasks[0];
  const nextCategory = nextTask ? categoryMap.get(nextTask.categoryId) : null;

  const dayTarget = goalProgress?.target || 240;
  const activePct = Math.min(
    100,
    Math.round((stats.focusMin / Math.max(1, dayTarget)) * 100),
  );
  const remainingPct = Math.max(0, 100 - activePct);
  const remainingMinutes = Math.max(0, dayTarget - stats.focusMin);
  const timerProgress = timer.durationSec
    ? Math.min(
        100,
        Math.max(0, ((timer.durationSec - timer.remainingSec) / timer.durationSec) * 100),
      )
    : 0;

  const recentSessions = [...state.sessions]
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
    .slice(0, 4);

  const focusCount = useCountUp(stats.focusMin);
  const sessionCount = useCountUp(stats.sessionCount);
  const taskCount = useCountUp(completedToday.length);
  const streakCount = useCountUp(streak);
  const scoreCount = useCountUp(score);

  const heroDate = formatDate(now, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const focusDelta = stats.focusMin - yesterday.focusMin;
  const focusDeltaLabel =
    focusDelta === 0
      ? 'Same as yesterday'
      : `${focusDelta > 0 ? '+' : '−'}${formatDuration(
          Math.abs(focusDelta),
        )} vs yesterday`;

  const completeTask = (task) => {
    dispatch({ type: 'SET_TASK_STATUS', id: task.id, status: 'completed' });
    push(`“${task.title}” completed.`, 'success');
  };

  return (
    <div className="page-stack dash-page">
      {timer.isActive ? (
        <div className="live-strip">
          <span className="pulse-dot" />
          <span className="num live-strip-time">
            {formatClock(timer.remainingSec)}
          </span>
          <span className="muted">
            {timer.status === 'paused' ? 'paused' : 'in focus'}
          </span>
          <strong>{activeTimerTask?.title || 'Open focus block'}</strong>
          <Link to="/focus" className="btn btn-sm">
            Open focus
          </Link>
        </div>
      ) : null}

      <div className="dash-top-grid">
        <div className="dash-left-stack">
          <section className="dash-card today-card">
            <div className="card-topline">
              <span className="card-kicker">Today&apos;s focus</span>
              <span className="soft-chip">
                <span className="soft-chip-dot" />
                {heroDate}
              </span>
            </div>
            <strong className="today-value num">
              {formatDuration(focusCount)}
            </strong>
            <span className="today-target">
              of {formatDuration(dayTarget)} daily goal
            </span>
            <div
              className="split-meter"
              role="img"
              aria-label={`${formatDuration(
                stats.focusMin,
              )} focused, ${formatDuration(remainingMinutes)} remaining`}
            >
              <span
                className="split-active"
                style={{ width: `${activePct}%` }}
              />
              <span className="split-rest" style={{ width: `${remainingPct}%` }} />
            </div>
            <div className="split-legend">
              <span>
                <i className="dot" style={{ background: 'var(--rest)' }} />
                Active <b>{formatDuration(stats.focusMin)}</b>
              </span>
              <span>
                <i className="dot" style={{ background: 'var(--pink)' }} />
                Left <b>{formatDuration(remainingMinutes)}</b>
              </span>
            </div>
            <div className="today-mini-grid">
              <div>
                <span>
                  <Clock size={12} />
                  Sessions
                </span>
                <strong className="num">{Math.round(sessionCount)}</strong>
              </div>
              <div>
                <span>
                  <CheckCircle2 size={12} />
                  Done
                </span>
                <strong className="num">{Math.round(taskCount)}</strong>
              </div>
              <div>
                <span>
                  <Flame size={12} />
                  Streak
                </span>
                <strong className="num">{Math.round(streakCount)}d</strong>
              </div>
            </div>
            <p className="today-delta">{focusDeltaLabel}</p>
          </section>

          <Link
            to={nextTask ? `/focus?taskId=${nextTask.id}` : '/focus'}
            className="focus-cta"
          >
            <span className="focus-cta-top">
              <span className="focus-cta-icon">
                <Play size={15} />
              </span>
              <span>{timer.isActive ? 'Focus in progress' : 'Next block'}</span>
            </span>
            <strong>
              {timer.isActive
                ? formatClock(timer.remainingSec)
                : nextTask
                  ? nextTask.title
                  : 'Start a focus block'}
            </strong>
            <span className="focus-cta-meta">
              {timer.isActive
                ? timer.status === 'paused'
                  ? 'Paused · open to resume'
                  : 'Running · open to continue'
                : nextTask
                  ? `${nextCategory?.name || 'Focus'} · ${formatDuration(
                      nextTask.estimateMin,
                    )}`
                  : `${state.settings.focusMin} minutes · ${
                      state.categories[0]?.name || 'Focus'
                    }`}
            </span>
            <span className="focus-cta-track" aria-hidden="true">
              <span
                style={{
                  width: `${timer.isActive ? timerProgress : activePct}%`,
                }}
              />
            </span>
            <span className="focus-cta-action">
              Open focus <ArrowRight size={14} />
            </span>
          </Link>
        </div>

        <section className="dash-card activity-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Activity</h2>
              <p className="card-sub">
                You logged <strong>{formatDuration(activeTotal)}</strong> this{' '}
                {range}
                {range === 'week' && previousWeekTotal > 0 ? (
                  <>
                    {' '}
                    —{' '}
                    <span
                      className={`inline-trend ${
                        weekDelta >= 0 ? 'is-up' : 'is-down'
                      }`}
                    >
                      {weekDelta >= 0 ? '+' : ''}
                      {weekDeltaPct}%
                    </span>{' '}
                    from last week
                  </>
                ) : null}
              </p>
            </div>
            <div className="segmented-control" role="group" aria-label="Activity range">
              <button
                type="button"
                className={range === 'week' ? 'active' : ''}
                onClick={() => setRange('week')}
              >
                Week
              </button>
              <button
                type="button"
                className={range === 'month' ? 'active' : ''}
                onClick={() => setRange('month')}
              >
                Month
              </button>
            </div>
          </div>

          <div className="activity-body">
            <div className="activity-total">
              <strong className="num">{formatDuration(activeTotal)}</strong>
              <div className="activity-total-meta">
                {range === 'week' && previousWeekTotal > 0 ? (
                  <span
                    className={`trend-chip ${
                      weekDelta >= 0 ? 'is-up' : 'is-down'
                    }`}
                  >
                    {weekDelta >= 0 ? (
                      <ArrowUpRight size={12} />
                    ) : (
                      <ArrowDownRight size={12} />
                    )}
                    {Math.abs(weekDeltaPct)}%
                  </span>
                ) : null}
                <span>{range === 'week' ? 'this week' : 'this month'}</span>
              </div>
            </div>
            <WeekChart
              data={activeSeries}
              height={260}
              tickInterval={range === 'month' ? 4 : 0}
            />
          </div>

          <div className="activity-foot">
            <div>
              <span>Daily average</span>
              <strong className="num">{formatDuration(activeAverage)}</strong>
            </div>
            <div>
              <span>Best day</span>
              <strong>
                {activeBest.minutes > 0
                  ? `${activeBest.label} · ${formatDuration(activeBest.minutes)}`
                  : '—'}
              </strong>
            </div>
            <div>
              <span>Sessions</span>
              <strong className="num">{activeSessionCount}</strong>
            </div>
          </div>
        </section>

        <section className="dash-card stats-card">
          <div className="card-head">
            <h2 className="card-title">Statistics</h2>
            <Link
              to="/analytics"
              className="card-icon-link"
              aria-label="Open analytics"
            >
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="stats-gauge">
            <ProgressRing
              value={scoreCount}
              size={188}
              stroke={14}
              track="var(--rule)"
              gradient={['var(--primary)', 'var(--rest)']}
              className="stats-ring"
            >
              <strong className="num">{Math.round(scoreCount)}</strong>
              <span>day score</span>
            </ProgressRing>
          </div>

          <div className="stats-rows">
            {weekSplit.length ? (
              weekSplit.slice(0, 4).map((category) => {
                const pct = weekTotal
                  ? Math.round((category.minutes / weekTotal) * 100)
                  : 0;
                return (
                  <div className="stats-row" key={category.id}>
                    <div className="stats-row-head">
                      <span>
                        <i
                          className="dot"
                          style={{ background: category.color }}
                        />
                        {category.name}
                      </span>
                      <strong className="num">{pct}%</strong>
                    </div>
                    <div className="stats-track">
                      <span
                        style={{
                          width: `${pct}%`,
                          background: category.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="muted">No focus time logged this week yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="dash-bottom-grid">
        <section className="dash-card tasks-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Today&apos;s tasks</h2>
              <p className="card-sub">
                {todayTasks.length} open · {completedToday.length} done
              </p>
            </div>
            <Link to="/tasks" className="card-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {todayTasks.length ? (
            <div className="task-tile-grid">
              {todayTasks.slice(0, 3).map((task, index) => {
                const category = categoryMap.get(task.categoryId);
                const featured = index === 0;
                return (
                  <article
                    className={`task-tile ${featured ? 'is-featured' : ''}`}
                    key={task.id}
                    style={{
                      '--delay': `${index * 70}ms`,
                      '--task-accent': category?.color || 'var(--primary)',
                    }}
                  >
                    <div className="task-tile-top">
                      <span className="task-time num">
                        {formatDuration(task.estimateMin)}
                      </span>
                      <button
                        type="button"
                        className="task-check"
                        onClick={() => completeTask(task)}
                        aria-label={`Mark ${task.title} complete`}
                      >
                        <Circle size={16} />
                      </button>
                    </div>
                    <span className="task-tag">
                      <i
                        className="dot"
                        style={{
                          background: featured
                            ? 'rgba(255, 255, 255, 0.85)'
                            : category?.color || 'var(--primary)',
                        }}
                      />
                      {category?.name || 'No category'}
                    </span>
                    <strong>{task.title}</strong>
                    <span className="task-desc-text">
                      {task.description || 'No description yet.'}
                    </span>
                    <div className="task-tile-foot">
                      <span
                        className={`priority-pill ${
                          featured ? 'is-featured' : `priority-${task.priority}`
                        }`}
                      >
                        {task.priority}
                      </span>
                      <Link
                        to={`/focus?taskId=${task.id}`}
                        className="task-start"
                      >
                        <Play size={12} />
                        Focus
                      </Link>
                    </div>
                  </article>
                );
              })}

              <Link to="/tasks?new=1" className="task-add-tile">
                <span className="task-add-icon">
                  <Plus size={18} />
                </span>
                <span>Add task</span>
              </Link>
            </div>
          ) : (
            <EmptyState
              title="Nothing due today"
              action={
                <Link to="/tasks?new=1" className="btn btn-sm">
                  <Plus size={14} />
                  Add a task
                </Link>
              }
            >
              The day is clear. Pick one intention and protect it.
            </EmptyState>
          )}

          <div className="task-footer">
            <span>
              <CheckCircle2 size={13} />
              {completedDue.length} of {todayDue.length} due today complete
            </span>
            <Link to="/tasks?new=1" className="text-link">
              <Plus size={13} />
              Add a task
            </Link>
          </div>
        </section>

        <section className="dash-card recent-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Recent sessions</h2>
              <p className="card-sub">Latest focus blocks</p>
            </div>
            <Link to="/analytics" className="card-link">
              History <ArrowRight size={14} />
            </Link>
          </div>

          {recentSessions.length ? (
            <ul className="recent-list">
              {recentSessions.map((session) => {
                const category = categoryMap.get(session.categoryId);
                const task = taskMap.get(session.taskId);
                return (
                  <li key={session.id}>
                    <span
                      className="recent-avatar"
                      style={{ background: category?.color || 'var(--primary)' }}
                      aria-hidden="true"
                    >
                      {category?.name?.[0] || 'F'}
                    </span>
                    <div className="recent-main">
                      <strong>
                        {task?.title || category?.name || 'Focus session'}
                      </strong>
                      <span>
                        {relativeDayLabel(session.date)} ·{' '}
                        {formatTime(session.startedAt)}
                      </span>
                    </div>
                    <span className="recent-duration num">
                      {formatDuration(session.actualSec / 60)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No sessions yet">
              Start a focus block and it will appear here.
            </EmptyState>
          )}
        </section>
      </div>

      <DayRuler
        sessions={stats.daySessions}
        categories={state.categories}
        date={now}
      />
    </div>
  );
}
