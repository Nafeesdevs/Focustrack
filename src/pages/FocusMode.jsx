import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Coffee,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  User,
} from 'lucide-react';
import { useApp } from '../store/AppProvider';
import { useTimer } from '../context/TimerProvider';
import { useToast } from '../context/ToastProvider';
import SessionList from '../components/focus/SessionList';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { formatClock, formatDuration } from '../utils/date';

const modeLabels = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
};

const distractionTypes = [
  { type: 'phone', label: 'Phone', icon: Smartphone },
  { type: 'person', label: 'Person', icon: User },
  { type: 'notification', label: 'Notification', icon: Bell },
  { type: 'other', label: 'Other', icon: MoreHorizontal },
];

export default function FocusMode() {
  const { state } = useApp();
  const timer = useTimer();
  const { selectTask, selectCategory, toggle, reset } = timer;
  const { push } = useToast();
  const [params] = useSearchParams();
  const [confirmAction, setConfirmAction] = useState(null);
  const appliedParam = useRef('');
  const taskIdParam = params.get('taskId');

  useEffect(() => {
    if (taskIdParam && appliedParam.current !== taskIdParam) {
      const task = state.tasks.find((item) => item.id === taskIdParam);
      if (task) {
        selectTask(task);
        appliedParam.current = taskIdParam;
        return;
      }
    }

    if (!timer.categoryId && state.categories[0]) {
      selectCategory(state.categories[0].id);
    }
  }, [
    taskIdParam,
    state.tasks,
    timer.categoryId,
    state.categories,
    selectTask,
    selectCategory,
  ]);

  useEffect(() => {
    const handleKey = (event) => {
      const tag = event.target.tagName;
      if (
        ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag) ||
        event.target.isContentEditable
      ) {
        return;
      }
      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        toggle();
      }
      if (event.key.toLowerCase() === 'r') {
        reset();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [toggle, reset]);

  const activeTasks = state.tasks.filter((task) => task.status !== 'completed');
  const selectedTask = state.tasks.find((task) => task.id === timer.taskId);
  const selectedCategory = state.categories.find(
    (category) => category.id === (selectedTask?.categoryId || timer.categoryId),
  );
  const active = timer.isActive;
  const finished = timer.status === 'finished';
  const progress = timer.durationSec
    ? ((timer.durationSec - timer.remainingSec) / timer.durationSec) * 100
    : 0;
  const elapsedMinutes = (timer.durationSec - timer.remainingSec) / 60;
  const modeLabel = modeLabels[timer.mode];

  const handleStart = () => {
    if (timer.mode === 'focus' && !timer.taskId && !timer.categoryId) {
      push('Choose a task or a category before starting.', 'info');
      return;
    }
    timer.start(timer.mode);
  };

  const confirmCopy =
    confirmAction === 'end'
      ? {
          title: 'End this session?',
          message:
            elapsedMinutes >= 1
              ? `${formatDuration(elapsedMinutes)} will be saved to your history.`
              : 'This session is under one minute, so it will not be saved.',
          label: 'End session',
        }
      : {
          title: 'Reset the timer?',
          message: 'The current session will be cleared without saving.',
          label: 'Reset timer',
        };

  return (
    <div className="focus-layout">
      <section className="focus-stage">
        <div className="focus-stage-head">
          <div className="mode-tabs" role="tablist" aria-label="Timer mode">
            {Object.entries(modeLabels).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={timer.mode === mode}
                className={`mode-tab ${timer.mode === mode ? 'active' : ''}`}
                onClick={() => timer.setMode(mode)}
                disabled={active}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="muted">
            {timer.mode === 'focus'
              ? selectedCategory?.name || 'Choose a category'
              : 'Recovery block'}
          </span>
        </div>

        <div className="timer-display">
          <p className="timer-mode">{modeLabel}</p>
          <p
            className={`timer-digits num ${timer.status === 'paused' ? 'is-paused' : ''}`}
            aria-live="polite"
          >
            {formatClock(timer.remainingSec)}
          </p>
          <div className="timer-progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="timer-context">
            {timer.mode === 'focus'
              ? selectedTask?.title || 'Open focus block'
              : timer.mode === 'shortBreak'
                ? 'Step away from the screen for a few minutes.'
                : 'A longer reset. Leave the desk.'}
          </p>
        </div>

        {!active && !finished && timer.mode === 'focus' ? (
          <div className="focus-setup">
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="focus-task">
                  Task (optional)
                </label>
                <select
                  id="focus-task"
                  className="select"
                  value={timer.taskId}
                  onChange={(event) => {
                    const task =
                      state.tasks.find((item) => item.id === event.target.value) ||
                      null;
                    timer.selectTask(task);
                  }}
                >
                  <option value="">No task — open focus</option>
                  {activeTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="label" htmlFor="focus-category">
                  Category
                </label>
                <select
                  id="focus-category"
                  className="select"
                  value={timer.categoryId}
                  onChange={(event) => timer.selectCategory(event.target.value)}
                  disabled={Boolean(selectedTask)}
                >
                  {state.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="muted">
              {selectedTask
                ? 'The task category is used for this session.'
                : 'Pick a category so the report knows where the time went.'}
            </p>
          </div>
        ) : null}

        {finished ? (
          <p className="completion-note">
            {timer.mode === 'focus'
              ? `${formatDuration(timer.durationSec / 60)} saved to your history.`
              : 'Break complete. The next block is yours to start.'}
          </p>
        ) : null}

        <div className="timer-controls">
          {active ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={timer.status === 'running' ? timer.pause : timer.resume}
              >
                {timer.status === 'running' ? (
                  <>
                    <Pause size={16} /> Pause
                  </>
                ) : (
                  <>
                    <Play size={16} /> Resume
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmAction('end')}
              >
                <Square size={14} /> End session
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmAction('reset')}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </>
          ) : finished ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => timer.start('focus')}
              >
                <Play size={16} /> Start another
              </button>
              {timer.mode === 'focus' ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => timer.start('shortBreak')}
                >
                  <Coffee size={16} /> Take a break
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={timer.reset}
              >
                Change task
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleStart}>
              <Play size={16} /> Start {modeLabel.toLowerCase()}
            </button>
          )}
        </div>

        {timer.mode === 'focus' && active ? (
          <div className="focus-tools">
            <div className="tool-block">
              <h3>Distractions</h3>
              <p className="muted">
                Log the interruption without stopping the timer.
              </p>
              <div className="distraction-buttons">
                {distractionTypes.map(({ type, label, icon: Icon }) => (
                  <button
                    key={type}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => timer.addDistraction(type)}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
              {timer.distractions.length ? (
                <ul className="distraction-list">
                  {timer.distractions.map((distraction, index) => (
                    <li key={`${distraction.at}-${index}`}>
                      <span>{distraction.type}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => timer.removeDistraction(index)}
                        aria-label={`Remove ${distraction.type} distraction`}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">None logged.</p>
              )}
            </div>

            <div className="tool-block">
              <h3>Session note</h3>
              <textarea
                className="textarea"
                rows={3}
                value={timer.note}
                onChange={(event) => timer.setNote(event.target.value)}
                placeholder="What moved forward? What got in the way?"
              />
            </div>

            <div className="tool-block">
              <h3>Focus quality</h3>
              <div className="quality-buttons" role="group" aria-label="Focus quality">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`quality-btn ${timer.quality === value ? 'active' : ''}`}
                    aria-pressed={timer.quality === value}
                    onClick={() => timer.setQuality(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <p className="muted">1 is scattered, 5 is locked in.</p>
            </div>
          </div>
        ) : null}
      </section>

      <aside className="focus-side">
        <div className="section-head">
          <h2 className="section-title">Recent sessions</h2>
          <span className="muted">{state.sessions.length} total</span>
        </div>
        <SessionList
          sessions={state.sessions}
          categories={state.categories}
          tasks={state.tasks}
          limit={6}
        />
        <div className="key-hints">
          <span>
            <kbd>Space</kbd> start or pause
          </span>
          <span>
            <kbd>R</kbd> reset
          </span>
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmLabel={confirmCopy.label}
        onConfirm={() => {
          if (confirmAction === 'end') timer.endEarly();
          else timer.reset();
          setConfirmAction(null);
        }}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
}
