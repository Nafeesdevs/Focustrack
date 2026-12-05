import { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useApp } from '../store/AppProvider';
import { useToast } from '../context/ToastProvider';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { exportCSV, exportJSON, validateImport } from '../utils/export';
import { uid } from '../utils/uid';

const categoryColors = [
  '#3355FF',
  '#12B981',
  '#F5A623',
  '#FF3D8B',
  '#7C3AED',
  '#0EA5E9',
  '#EF4444',
  '#8B5CF6',
];

export default function Settings() {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const [confirm, setConfirm] = useState(null);
  const fileInput = useRef(null);
  const settings = state.settings;

  const updateSettings = (patch) => {
    dispatch({ type: 'UPDATE_SETTINGS', settings: patch });
  };

  const updateCategory = (id, patch) => {
    const category = state.categories.find((item) => item.id === id);
    if (!category) return;
    dispatch({
      type: 'UPDATE_CATEGORY',
      category: { ...category, ...patch },
    });
  };

  const addCategory = () => {
    dispatch({
      type: 'ADD_CATEGORY',
      category: {
        id: uid('cat'),
        name: 'New category',
        color: categoryColors[state.categories.length % categoryColors.length],
        weeklyTargetMin: 0,
      },
    });
    push('Category added. Rename it and choose a colour.', 'success');
  };

  const requestDeleteCategory = (category) => {
    const inUse =
      state.tasks.some((task) => task.categoryId === category.id) ||
      state.sessions.some((session) => session.categoryId === category.id) ||
      state.goals.some((goal) => goal.categoryId === category.id);
    if (inUse) {
      push(
        'This category is in use. Reassign its tasks, sessions, and goals first.',
        'info',
      );
      return;
    }
    setConfirm({ type: 'category', category });
  };

  const toggleNotifications = async (checked) => {
    if (!checked) {
      updateSettings({ notifications: false });
      return;
    }
    if (!('Notification' in window)) {
      push('This browser does not support notifications.', 'info');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      updateSettings({ notifications: true });
      push('Browser notifications enabled.', 'success');
    } else {
      updateSettings({ notifications: false });
      push('Notification permission was not granted.', 'info');
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data = validateImport(parsed);
      if (!data) throw new Error('Invalid backup shape');
      dispatch({ type: 'IMPORT_DATA', data });
      push('Backup restored.', 'success');
    } catch {
      push('That file is not a FocusTrack backup.', 'error');
    } finally {
      event.target.value = '';
    }
  };

  const confirmCopy =
    confirm?.type === 'clear'
      ? {
          title: 'Clear all data?',
          message:
            'Tasks, sessions, and goals will be removed. Categories and settings return to their defaults. Export a backup first if you need one.',
          label: 'Clear data',
        }
      : confirm?.type === 'demo'
        ? {
            title: 'Restore demo data?',
            message:
              'This replaces your current data with the sample set. Export a backup first if you need one.',
            label: 'Restore demo',
          }
        : {
            title: 'Delete this category?',
            message: `“${confirm?.category?.name || 'This category'}” will be removed.`,
            label: 'Delete category',
          };

  return (
    <div className="page-stack settings-page">
      <section className="settings-section">
        <div>
          <h2>Profile</h2>
          <p className="muted">The name shown in the sidebar and reports.</p>
        </div>
        <div className="field settings-field">
          <label className="label" htmlFor="settings-name">
            Display name
          </label>
          <input
            id="settings-name"
            className="input"
            value={settings.name}
            onChange={(event) => updateSettings({ name: event.target.value })}
          />
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Timer</h2>
          <p className="muted">
            Changes apply to the next session. A session in progress keeps its
            original length.
          </p>
        </div>
        <div className="form-grid settings-field">
          <div className="field">
            <label className="label" htmlFor="settings-focus">
              Focus length (minutes)
            </label>
            <input
              id="settings-focus"
              type="number"
              min="1"
              className="input"
              value={settings.focusMin}
              onChange={(event) =>
                updateSettings({ focusMin: Math.max(1, Number(event.target.value) || 1) })
              }
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="settings-short">
              Short break (minutes)
            </label>
            <input
              id="settings-short"
              type="number"
              min="1"
              className="input"
              value={settings.shortBreakMin}
              onChange={(event) =>
                updateSettings({
                  shortBreakMin: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="settings-long">
              Long break (minutes)
            </label>
            <input
              id="settings-long"
              type="number"
              min="1"
              className="input"
              value={settings.longBreakMin}
              onChange={(event) =>
                updateSettings({
                  longBreakMin: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="settings-long-every">
              Long break every
            </label>
            <input
              id="settings-long-every"
              type="number"
              min="1"
              className="input"
              value={settings.longBreakEvery}
              onChange={(event) =>
                updateSettings({
                  longBreakEvery: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Schedule</h2>
          <p className="muted">This changes how weekly reports and goals are grouped.</p>
        </div>
        <div className="field settings-field">
          <label className="label" htmlFor="settings-week-start">
            Week starts on
          </label>
          <select
            id="settings-week-start"
            className="select"
            value={settings.weekStartsOn}
            onChange={(event) =>
              updateSettings({ weekStartsOn: Number(event.target.value) })
            }
          >
            <option value={1}>Monday</option>
            <option value={0}>Sunday</option>
          </select>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Appearance</h2>
          <p className="muted">The palette is built for both light and dark mode.</p>
        </div>
        <div className="segmented settings-field" role="group" aria-label="Theme">
          <button
            type="button"
            className={`segment ${settings.theme === 'light' ? 'active' : ''}`}
            onClick={() => updateSettings({ theme: 'light' })}
          >
            Light
          </button>
          <button
            type="button"
            className={`segment ${settings.theme === 'dark' ? 'active' : ''}`}
            onClick={() => updateSettings({ theme: 'dark' })}
          >
            Dark
          </button>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Notifications and sound</h2>
          <p className="muted">
            Notifications only fire while FocusTrack is open in a tab.
          </p>
        </div>
        <div className="settings-field">
          <label className="toggle-row">
            <span>
              <Volume2 size={16} />
              Play a chime when a session ends
            </span>
            <input
              type="checkbox"
              checked={settings.sound}
              onChange={(event) => updateSettings({ sound: event.target.checked })}
            />
          </label>
          <label className="toggle-row">
            <span>
              <Bell size={16} />
              Show browser notifications
            </span>
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={(event) => toggleNotifications(event.target.checked)}
            />
          </label>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Categories</h2>
          <p className="muted">
            Categories colour the timeline and split your reports. Weekly targets
            are optional.
          </p>
        </div>
        <div className="settings-field">
          <div className="category-list">
            {state.categories.map((category) => (
              <div className="category-row" key={category.id}>
                <input
                  type="color"
                  value={category.color}
                  onChange={(event) =>
                    updateCategory(category.id, { color: event.target.value })
                  }
                  aria-label={`${category.name} colour`}
                />
                <input
                  className="input"
                  value={category.name}
                  onChange={(event) =>
                    updateCategory(category.id, { name: event.target.value })
                  }
                  aria-label="Category name"
                />
                <input
                  className="input num"
                  type="number"
                  min="0"
                  step="30"
                  value={category.weeklyTargetMin}
                  onChange={(event) =>
                    updateCategory(category.id, {
                      weeklyTargetMin: Math.max(0, Number(event.target.value) || 0),
                    })
                  }
                  aria-label={`${category.name} weekly target in minutes`}
                />
                <span className="muted category-unit">min / week</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => requestDeleteCategory(category)}
                  aria-label={`Delete ${category.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-sm" onClick={addCategory}>
            <Plus size={14} />
            Add category
          </button>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Data</h2>
          <p className="muted">
            Everything is stored in this browser. Export a backup before clearing
            site data or moving devices.
          </p>
        </div>
        <div className="settings-field data-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              exportJSON(state);
              push('Backup downloaded.', 'success');
            }}
          >
            <Download size={15} />
            Export JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              exportCSV(state);
              push('Sessions exported as CSV.', 'success');
            }}
          >
            <Download size={15} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileInput.current?.click()}
          >
            <Upload size={15} />
            Import JSON
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            hidden
            onChange={handleImport}
          />
          <button
            type="button"
            className="btn"
            onClick={() => setConfirm({ type: 'demo' })}
          >
            <RotateCcw size={15} />
            Restore demo
          </button>
          <button
            type="button"
            className="btn btn-signal"
            onClick={() => setConfirm({ type: 'clear' })}
          >
            <Trash2 size={15} />
            Clear all data
          </button>
        </div>
      </section>

      <section className="settings-section about-section">
        <div>
          <h2>About FocusTrack</h2>
          <p>
            FocusTrack records what you start, what interrupts you, and how much
            focused time you actually bank. There is no account, no server, and no
            sync.
          </p>
          <p className="muted">
            A browser cannot see other applications automatically. Time is recorded
            when you start a session, which keeps the data honest and the privacy
            simple. The productivity score is an application-defined indicator, not
            a scientific measure.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmLabel={confirmCopy.label}
        onConfirm={() => {
          if (confirm?.type === 'clear') {
            dispatch({ type: 'CLEAR_DATA' });
            push('All local data cleared.', 'success');
          } else if (confirm?.type === 'demo') {
            dispatch({ type: 'RESTORE_DEMO' });
            push('Demo data restored.', 'success');
          } else if (confirm?.type === 'category' && confirm.category) {
            dispatch({ type: 'DELETE_CATEGORY', id: confirm.category.id });
            push('Category deleted.', 'success');
          }
        }}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
