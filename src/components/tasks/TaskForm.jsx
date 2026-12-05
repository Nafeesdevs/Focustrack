import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { uid } from '../../utils/uid';

const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const statuses = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

function blankTask(categories) {
  return {
    title: '',
    description: '',
    categoryId: categories[0]?.id || '',
    priority: 'medium',
    dueDate: '',
    estimateMin: 30,
    status: 'todo',
  };
}

export default function TaskForm({ open, task, categories, onClose, onSave }) {
  const [form, setForm] = useState(() => blankTask(categories));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm(task ? { ...task, dueDate: task.dueDate || '' } : blankTask(categories));
    setErrors({});
  }, [open, task, categories]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Give the task a title.';
    if (!form.categoryId) nextErrors.categoryId = 'Choose a category.';
    const estimate = Number(form.estimateMin);
    if (!Number.isFinite(estimate) || estimate <= 0) {
      nextErrors.estimateMin = 'Enter a positive number of minutes.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSave({
      ...form,
      id: task?.id || uid('task'),
      title: form.title.trim(),
      description: form.description.trim(),
      estimateMin: estimate,
      dueDate: form.dueDate || null,
      createdAt: task?.createdAt || new Date().toISOString(),
      completedAt: task?.completedAt || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="task-form" className="btn btn-primary">
            {task ? 'Save changes' : 'Add task'}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} noValidate>
        <div className="field">
          <label className="label" htmlFor="task-title">
            Title
          </label>
          <input
            id="task-title"
            className="input"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="What needs to be done?"
            autoFocus
          />
          {errors.title ? <p className="error">{errors.title}</p> : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="task-description">
            Description <span className="muted">(optional)</span>
          </label>
          <textarea
            id="task-description"
            className="textarea"
            rows={3}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder="A sentence of context for future you."
          />
        </div>

        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="task-category">
              Category
            </label>
            <select
              id="task-category"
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
            <label className="label" htmlFor="task-priority">
              Priority
            </label>
            <select
              id="task-priority"
              className="select"
              value={form.priority}
              onChange={(event) => update('priority', event.target.value)}
            >
              {priorities.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="task-due">
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={form.dueDate || ''}
              onChange={(event) => update('dueDate', event.target.value)}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="task-estimate">
              Estimate (minutes)
            </label>
            <input
              id="task-estimate"
              type="number"
              min="1"
              step="5"
              className="input"
              value={form.estimateMin}
              onChange={(event) => update('estimateMin', event.target.value)}
            />
            {errors.estimateMin ? (
              <p className="error">{errors.estimateMin}</p>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="task-status">
              Status
            </label>
            <select
              id="task-status"
              className="select"
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
