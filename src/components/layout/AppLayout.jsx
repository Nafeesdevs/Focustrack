import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  LayoutDashboard,
  ListTodo,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Target,
  Timer as TimerIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import { useTimer } from '../../context/TimerProvider';
import {
  formatClock,
  formatDate,
  formatDuration,
  toDateKey,
} from '../../utils/date';
import { getDailyFocusGoal, getDayStats } from '../../utils/stats';

const navItems = [
  { to: '/dashboard', label: 'Today', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/focus', label: 'Focus', icon: TimerIcon },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

const titles = {
  '/dashboard': 'Today',
  '/tasks': 'Tasks',
  '/focus': 'Focus',
  '/analytics': 'Analytics',
  '/goals': 'Goals',
  '/settings': 'Settings',
};

export default function AppLayout() {
  const { state, dispatch } = useApp();
  const timer = useTimer();
  const location = useLocation();
  const title = titles[location.pathname] || 'FocusTrack';
  const dark = state.settings.theme === 'dark';
  const todayStats = getDayStats(state, toDateKey());
  const dailyGoal = getDailyFocusGoal(state.goals);
  const todayGoalPct = dailyGoal?.target
    ? Math.min(100, Math.round((todayStats.focusMin / dailyGoal.target) * 100))
    : 0;

  useEffect(() => {
    if (timer.status === 'running' || timer.status === 'paused') {
      document.title = `${formatClock(timer.remainingSec)} · ${
        timer.mode === 'focus' ? 'Focus' : 'Break'
      } · FocusTrack`;
    } else {
      document.title = 'FocusTrack — focus and time';
    }
  }, [timer.status, timer.remainingSec, timer.mode]);

  const toggleTheme = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: { theme: dark ? 'light' : 'dark' },
    });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand" aria-label="FocusTrack home">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span>FocusTrack</span>
        </Link>

        <nav className="nav" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={17} strokeWidth={1.6} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-today">
            <div className="sidebar-today-head">
              <span>Today</span>
              <span className="num">{todayGoalPct}%</span>
            </div>
            <strong className="num">{formatDuration(todayStats.focusMin)}</strong>
            <span>
              {todayStats.sessionCount}{' '}
              {todayStats.sessionCount === 1 ? 'session' : 'sessions'}
            </span>
            <div className="sidebar-today-track" aria-hidden="true">
              <span style={{ width: `${todayGoalPct}%` }} />
            </div>
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            <span>{dark ? 'Light theme' : 'Dark theme'}</span>
          </button>
          <p className="sidebar-note">
            Data stays in this browser. Export it from Settings.
          </p>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="page-date">
              {formatDate(new Date(), {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="topbar-theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {timer.status === 'running' || timer.status === 'paused' ? (
              <Link to="/focus" className="timer-pill">
                <span
                  className={`pulse-dot ${
                    timer.status === 'paused' ? 'paused' : ''
                  }`}
                />
                <span className="num">{formatClock(timer.remainingSec)}</span>
                <span className="muted">
                  {timer.status === 'paused' ? 'paused' : 'focusing'}
                </span>
              </Link>
            ) : null}
            {timer.status === 'finished' ? (
              <Link to="/focus" className="timer-pill">
                Session complete
              </Link>
            ) : null}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
