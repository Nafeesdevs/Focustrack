import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { uid } from '../../utils/uid';
import {
  fromDateTimeInputs,
  toDateKey,
  toTimeInput,
} from '../../utils/date';

function defaultTime() {
  const date = new Date();
  date.setMinutes(Math.floor(date.getMinutes() / 5) * 5, 0, 0);
  return toTimeInput(date);
}

function blankSession(categories) {
  return {
    date: toDateKey(),
    time: defaultTime(),
    durationMin: 25,
    categoryId: categories[0]?.id || '',
    taskId: '',
    completed: true,
    quality: '',
    note: '',
  };
}

export default function SessionForm({
  open,
  session,
  categories,
  tasks,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() => blankSession(categories));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm(
      session
        ? {
            date: session.date || toDateKey(session.startedAt),
            time: toTimeInput(session.startedAt),
            durationMin: Math.max(
              1,
              Math.round((session.actualSec || 0) / 60),
            ),
            categoryId: session.categoryId || categories[0]?.id || '',
            taskId: session.taskId || '',
            completed: Boolean(session.completed),
            quality: session.quality ? String(session.quality) : '',
            note: session.note || '',
          }
        : blankSession(categories),
    );
    setErrors({});
  }, [open, session, categories]);

  const update = (field, value) => {
    setForm((current) => {
      if (field === 'taskId') {
        const task = tasks.find((item) => item.id === value);
        return {
          ...current,
          taskId: value,
          categoryId: task ? task.categoryId : current.categoryId,
        };
      }
      return { ...current, [field]: value };
    });
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const duration = Number(form.durationMin);
    if (!form.date) nextErrors.date = 'Choose a date.';
    if (!form.time) nextErrors.time = 'Choose a start time.';
    if (!Number.isFinite(duration) || duration <= 0) {
      nextErrors.durationMin = 'Enter a positive number of minutes.';
    }
    if (!form.categoryId) nextErrors.categoryId = 'Choose a category.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const startedAt = fromDateTimeInputs(form.date, form.time);
    const endedAt = new Date(startedAt.getTime() + duration * 60000);

    onSave({
      id: session?.id || uid('session'),
      taskId: form.taskId || null,
      categoryId: form.categoryId,
      type: 'focus',
      date: form.date,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      plannedMin: duration,
      actualSec: duration * 60,
      completed: Boolean(form.completed),
      distractions: session?.distractions || [],
      note: form.note.trim(),
      quality: form.quality ? Number(form.quality) : null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={session ? 'Edit session' : 'Add a session'}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="session-form" className="btn btn-primary">
            {session ? 'Save changes' : 'Add session'}
          </button>
        </>
      }
    >
      <form id="session-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="session-date">
              Date
            </label>
            <input
              id="session-date"
              type="date"
              className="input"
              value={form.date}
              onChange={(event) => update('date', event.target.value)}
            />
            {errors.date ? <p className="error">{errors.date}</p> : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="session-time">
              Started at
            </label>
            <input
              id="session-time"
              type="time"
              className="input"
              value={form.time}
              onChange={(event) => update('time', event.target.value)}
            />
            {errors.time ? <p className="error">{errors.time}</p> : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="session-duration">
              Duration (minutes)
            </label>
            <input
              id="session-duration"
              type="number"
              min="1"
              step="1"
              className="input"
              value={form.durationMin}
              onChange={(event) => update('durationMin', event.target.value)}
            />
            {errors.durationMin ? (
              <p className="error">{errors.durationMin}</p>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="session-category">
              Category
            </label>
            <select
              id="session-category"
              className="select"
              value={form.categoryId}
              onChange={(event) => update('categoryId', event.target.value)}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId ? (
              <p className="error">{errors.categoryId}</p>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="session-task">
              Task (optional)
            </label>
            <select
              id="session-task"
              className="select"
              value={form.taskId}
              onChange={(event) => update('taskId', event.target.value)}
            >
              <option value="">No task — open focus</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="session-quality">
              Focus quality
            </label>
            <select
              id="session-quality"
              className="select"
              value={form.quality}
              onChange={(event) => update('quality', event.target.value)}
            >
              <option value="">Not rated</option>
              <option value="1">1 — Scattered</option>
              <option value="2">2</option>
              <option value="3">3 — Steady</option>
              <option value="4">4</option>
              <option value="5">5 — Locked in</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="session-note">
            Note <span className="muted">(optional)</span>
          </label>
          <textarea
            id="session-note"
            className="textarea"
            rows={3}
            value={form.note}
            onChange={(event) => update('note', event.target.value)}
            placeholder="What moved forward? What got in the way?"
          />
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={form.completed}
            onChange={(event) => update('completed', event.target.checked)}
          />
          <span>I completed the full block</span>
        </label>
      </form>
    </Modal>
  );
}
