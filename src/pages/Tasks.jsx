import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, CircleDashed, Clock3, Plus, Search, ListTodo } from 'lucide-react';
import { useApp } from '../store/AppProvider';
import { useToast } from '../context/ToastProvider';
import TaskForm from '../components/tasks/TaskForm';
import TaskCard from '../components/tasks/TaskCard';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';

const columns = [
  { key: 'todo', label: 'To do', icon: CircleDashed, tone: 'primary' },
  { key: 'in_progress', label: 'In progress', icon: Clock3, tone: 'goal' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'rest' },
];

export default function Tasks() {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('all');
  const [category, setCategory] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const newParam = searchParams.get('new');

  useEffect(() => {
    if (newParam !== '1') return;
    setEditing(null);
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [newParam]);

  const categoryMap = useMemo(
    () => new Map(state.categories.map((item) => [item.id, item])),
    [state.categories],
  );

  const filtered = state.tasks.filter((task) => {
    const haystack = `${task.title} ${task.description}`.toLowerCase();
    if (search && !haystack.includes(search.toLowerCase())) return false;
    if (priority !== 'all' && task.priority !== priority) return false;
    if (category !== 'all' && task.categoryId !== category) return false;
    return true;
  });

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    setFormOpen(true);
  };

  const saveTask = (payload) => {
    if (editing) {
      dispatch({ type: 'UPDATE_TASK', task: payload });
      push('Task updated.', 'success');
    } else {
      dispatch({ type: 'ADD_TASK', task: payload });
      push('Task added.', 'success');
    }
    setFormOpen(false);
    setEditing(null);
  };

  const deleteTask = () => {
    if (!deleting) return;
    dispatch({ type: 'DELETE_TASK', id: deleting.id });
    push('Task deleted. Its sessions are kept.', 'success');
    setDeleting(null);
  };

  const changeStatus = (task, status) => {
    dispatch({ type: 'SET_TASK_STATUS', id: task.id, status });
    push(
      status === 'completed' ? `“${task.title}” completed.` : 'Task updated.',
      'success',
    );
  };

  const hasFilters = search || priority !== 'all' || category !== 'all';

  return (
    <div className="page-stack">
      <div className="toolbar">
        <div className="search-field">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search tasks"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search tasks"
          />
        </div>
        <select
          className="select select-compact"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          className="select select-compact"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {state.categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={16} />
          New task
        </button>
      </div>

      {state.tasks.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
              <Plus size={14} />
              Add your first task
            </button>
          }
        >
          A task is a decision about what deserves your focus.
        </EmptyState>
      ) : (
        <div className="task-board">
          {columns.map((column) => {
            const tasks = filtered.filter((task) => task.status === column.key);
            return (
              <section
                className={`task-column task-column-${column.tone}`}
                key={column.key}
              >
                <div className="task-column-head">
                  <div className="task-column-title">
                    <span className="task-column-dot" aria-hidden="true" />
                    <h2>{column.label}</h2>
                  </div>
                  <span className="num task-column-count">{tasks.length}</span>
                </div>
                <div className="task-column-body">
                  {tasks.length ? (
                    tasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        category={categoryMap.get(task.categoryId)}
                        sessions={state.sessions}
                        onEdit={() => openEdit(task)}
                        onDelete={() => setDeleting(task)}
                        onStatus={(status) => changeStatus(task, status)}
                        onFocus={() => navigate(`/focus?taskId=${task.id}`)}
                      />
                    ))
                  ) : (
                    <p className="column-empty">
                      {hasFilters ? 'No matches here.' : 'Nothing here yet.'}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <TaskForm
        open={formOpen}
        task={editing}
        categories={state.categories}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={saveTask}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this task?"
        message={
          deleting
            ? `“${deleting.title}” will be removed. Focus sessions already recorded against it are kept.`
            : ''
        }
        confirmLabel="Delete task"
        onConfirm={deleteTask}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
