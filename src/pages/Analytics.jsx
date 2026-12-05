import { useState } from 'react';
import { useApp } from '../store/AppProvider';
import { useToast } from '../context/ToastProvider';
import WeekChart from '../components/dashboard/WeekChart';
import CategoryBars from '../components/analytics/CategoryBars';
import Heatmap from '../components/analytics/Heatmap';
import SessionLog from '../components/focus/SessionLog';
import SessionForm from '../components/focus/SessionForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import {
  addDays,
  formatDuration,
  formatShortDate,
  toDateKey,
} from '../utils/date';
import {
  focusMinutes,
  getCategorySplit,
  getDailyFocusGoal,
  getRange,
  getRangeDays,
  getTaskMetrics,
  sessionMinutes,
  sessionsInRange,
} from '../utils/stats';

const filters = [
  { key: 'today', label: 'Today' },
  { key: 'thisWeek', label: 'This week' },
  { key: 'lastWeek', label: 'Last week' },
  { key: 'thisMonth', label: 'This month' },
  { key: 'lastMonth', label: 'Last month' },
];

export default function Analytics() {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const [filter, setFilter] = useState('thisWeek');
  const [sessionFormOpen, setSessionFormOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);
  const [showAllSessions, setShowAllSessions] = useState(false);
  const range = getRange(filter, state.settings.weekStartsOn);
  const rangeSessions = sessionsInRange(state.sessions, range.startKey, range.endKey);
  const totalFocus = rangeSessions.reduce(
    (sum, session) => sum + sessionMinutes(session),
    0,
  );
  const average = totalFocus / range.days;
  const longest = rangeSessions.reduce(
    (max, session) => Math.max(max, sessionMinutes(session)),
    0,
  );
  const completedSessions = rangeSessions.filter((session) => session.completed).length;

  const chartData = getRangeDays(range).map((day) => ({
    ...day,
    minutes: rangeSessions
      .filter((session) => session.date === day.date)
      .reduce((sum, session) => sum + sessionMinutes(session), 0),
  }));

  const categorySplit = getCategorySplit(
    state.sessions,
    state.categories,
    range.startKey,
    range.endKey,
  );
  const taskMetrics = getTaskMetrics(state.tasks, range.startKey, range.endKey);
  const dailyGoal = getDailyFocusGoal(state.goals);

  const bestDay = chartData.reduce(
    (best, day) => (day.minutes > best.minutes ? day : best),
    { minutes: 0, label: '' },
  );
  const topCategory = categorySplit[0];
  const distractionTotal = rangeSessions.reduce(
    (sum, session) => sum + (session.distractions?.length || 0),
    0,
  );
  const focusHours = totalFocus / 60;
  const distractionRate = focusHours > 0 ? distractionTotal / focusHours : 0;
  const previousStart = addDays(range.start, -range.days);
  const previousTotal = focusMinutes(
    state.sessions,
    toDateKey(previousStart),
    range.startKey,
  );
  const delta = totalFocus - previousTotal;

  const insights = [];
  if (bestDay.minutes > 0) {
    insights.push(
      `${bestDay.label} was your strongest day with ${formatDuration(bestDay.minutes)}.`,
    );
  }
  if (topCategory) {
    insights.push(
      `${topCategory.name} took ${Math.round(
        (topCategory.minutes / totalFocus) * 100,
      )}% of your focus time.`,
    );
  }
  if (totalFocus > 0) {
    insights.push(
      `${distractionRate.toFixed(1)} distractions per focused hour.`,
    );
  }
  if (previousTotal > 0) {
    insights.push(
      delta >= 0
        ? `You focused ${formatDuration(Math.abs(delta))} more than the previous ${range.days} days.`
        : `You focused ${formatDuration(Math.abs(delta))} less than the previous ${range.days} days.`,
    );
  }

  const openNewSession = () => {
    setEditingSession(null);
    setSessionFormOpen(true);
  };

  const saveSession = (payload) => {
    if (editingSession) {
      dispatch({ type: 'UPDATE_SESSION', session: payload });
      push('Session updated.', 'success');
    } else {
      dispatch({ type: 'ADD_SESSION', session: payload });
      push('Session added.', 'success');
    }
    setSessionFormOpen(false);
    setEditingSession(null);
  };

  const deleteSession = () => {
    if (!deletingSession) return;
    dispatch({ type: 'DELETE_SESSION', id: deletingSession.id });
    push('Session deleted.', 'success');
    setDeletingSession(null);
  };

  return (
    <div className="page-stack">
      <div className="toolbar analytics-toolbar">
        <div className="segmented" role="group" aria-label="Report period">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`segment ${filter === item.key ? 'active' : ''}`}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="muted">
          {range.label} · {formatShortDate(range.start)}
          {range.days > 1
            ? ` to ${formatShortDate(addDays(range.end, -1))}`
            : ''}
        </span>
      </div>

      <div className="stat-line">
        <div className="stat">
          <strong>{formatDuration(totalFocus)}</strong>
          <span>focused</span>
        </div>
        <div className="stat">
          <strong>{formatDuration(average)}</strong>
          <span>average per day</span>
        </div>
        <div className="stat">
          <strong>{formatDuration(longest)}</strong>
          <span>longest session</span>
        </div>
        <div className="stat">
          <strong>
            {completedSessions}
            <span className="stat-sub"> / {rangeSessions.length}</span>
          </strong>
          <span>sessions completed</span>
        </div>
      </div>

      <section>
        <div className="section-head">
          <h2 className="section-title">Focus by day</h2>
          <span className="muted">{formatDuration(totalFocus)} total</span>
        </div>
        {rangeSessions.length ? (
          <WeekChart data={chartData} height={280} />
        ) : (
          <EmptyState title="No focus sessions in this period">
            Choose another period, or start a focus block to give the report
            something to measure.
          </EmptyState>
        )}
      </section>

      <div className="analytics-grid">
        <section>
          <h2 className="section-title">By category</h2>
          <CategoryBars data={categorySplit} />
        </section>

        <section>
          <h2 className="section-title">Tasks</h2>
          <div className="metric-rows">
            <div>
              <span>Due in this period</span>
              <strong className="num">{taskMetrics.total}</strong>
            </div>
            <div>
              <span>Completed</span>
              <strong className="num">{taskMetrics.completed}</strong>
            </div>
            <div>
              <span>Still open</span>
              <strong className="num">{taskMetrics.pending}</strong>
            </div>
            <div>
              <span>Overdue now</span>
              <strong className={`num ${taskMetrics.overdue ? 'overdue' : ''}`}>
                {taskMetrics.overdue}
              </strong>
            </div>
            <div>
              <span>Completion rate</span>
              <strong className="num">{Math.round(taskMetrics.rate)}%</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="rule-section">
        <div className="section-head">
          <h2 className="section-title">Consistency</h2>
          <span className="muted">Last 14 weeks, shaded against your daily goal</span>
        </div>
        <Heatmap
          sessions={state.sessions}
          target={dailyGoal?.target || 180}
          weeks={14}
        />
      </section>

      <section className="rule-section">
        <div className="section-head">
          <h2 className="section-title">What the data says</h2>
        </div>
        {insights.length ? (
          <ul className="insight-list">
            {insights.map((insight) => (
              <li key={insight}>{insight}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            Track a few sessions and this section will start pointing at patterns.
          </p>
        )}
      </section>

      <section className="rule-section">
        <div className="section-head">
          <h2 className="section-title">Session history</h2>
          <div className="section-actions">
            {state.sessions.length > 12 ? (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setShowAllSessions((current) => !current)}
              >
                {showAllSessions
                  ? 'Show recent'
                  : `Show all ${state.sessions.length}`}
              </button>
            ) : null}
            <button type="button" className="btn btn-sm" onClick={openNewSession}>
              Add session
            </button>
          </div>
        </div>
        <SessionLog
          sessions={state.sessions}
          categories={state.categories}
          tasks={state.tasks}
          limit={showAllSessions ? undefined : 12}
          onEdit={(session) => {
            setEditingSession(session);
            setSessionFormOpen(true);
          }}
          onDelete={(session) => setDeletingSession(session)}
          onAdd={openNewSession}
        />
      </section>

      <SessionForm
        open={sessionFormOpen}
        session={editingSession}
        categories={state.categories}
        tasks={state.tasks}
        onClose={() => {
          setSessionFormOpen(false);
          setEditingSession(null);
        }}
        onSave={saveSession}
      />

      <ConfirmDialog
        open={Boolean(deletingSession)}
        title="Delete this session?"
        message={
          deletingSession
            ? `${formatDuration(
                (deletingSession.actualSec || 0) / 60,
              )} of focus will be removed from your reports.`
            : ''
        }
        confirmLabel="Delete session"
        onConfirm={deleteSession}
        onClose={() => setDeletingSession(null)}
      />
    </div>
  );
}
