import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { uid } from '../../utils/uid';

const metricOptions = [
  { value: 'focusMin', label: 'Focus time (minutes)' },
  { value: 'tasksCompleted', label: 'Tasks completed' },
  { value: 'sessions', label: 'Focus sessions' },
];

function blankGoal() {
  return {
    metric: 'focusMin',
    period: 'daily',
    target: 60,
    categoryId: '',
  };
}

export default function GoalForm({ open, goal, categories, onClose, onSave }) {
  const [form, setForm] = useState(blankGoal);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(
      goal
        ? {
            metric: goal.metric,
            period: goal.period,
            target: goal.target,
            categoryId: goal.categoryId || '',
          }
        : blankGoal(),
    );
    setError('');
  }, [open, goal]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    const target = Number(form.target);
    if (!Number.isFinite(target) || target <= 0) {
      setError('Enter a target above zero.');
      return;
    }
    onSave({
      id: goal?.id || uid('goal'),
      metric: form.metric,
      period: form.period,
      target,
      categoryId: form.categoryId || null,
      createdAt: goal?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit goal' : 'New goal'}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="goal-form" className="btn btn-primary">
            {goal ? 'Save changes' : 'Add goal'}
          </button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} noValidate>
        <div className="field">
          <label className="label" htmlFor="goal-metric">
            Measure
          </label>
          <select
            id="goal-metric"
            className="select"
            value={form.metric}
            onChange={(event) => update('metric', event.target.value)}
          >
            {metricOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="goal-period">
              Period
            </label>
            <select
              id="goal-period"
              className="select"
              value={form.period}
              onChange={(event) => update('period', event.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="goal-target">
              Target
            </label>
            <input
              id="goal-target"
              type="number"
              min="1"
              step="5"
              className="input"
              value={form.target}
              onChange={(event) => update('target', event.target.value)}
              autoFocus
            />
            {error ? <p className="error">{error}</p> : null}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="goal-category">
            Category
          </label>
          <select
            id="goal-category"
            className="select"
            value={form.categoryId}
            onChange={(event) => update('categoryId', event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
