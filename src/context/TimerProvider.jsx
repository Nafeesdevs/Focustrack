import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useApp } from '../store/AppProvider';
import { useToast } from './ToastProvider';
import { formatClock, toDateKey } from '../utils/date';
import { playChime } from '../utils/sound';

const TIMER_KEY = 'focustrack.timer.v1';
const TimerContext = createContext(null);

const modeMinutes = (mode, settings) => {
  if (mode === 'shortBreak') return settings.shortBreakMin;
  if (mode === 'longBreak') return settings.longBreakMin;
  return settings.focusMin;
};

function baseTimer(settings, mode = 'focus') {
  const minutes = modeMinutes(mode, settings);
  return {
    mode,
    status: 'idle',
    durationSec: minutes * 60,
    remainingSec: minutes * 60,
    endsAt: null,
    startedAt: null,
    finishedAt: null,
    taskId: '',
    categoryId: '',
    distractions: [],
    note: '',
    quality: 0,
    saved: false,
  };
}

function loadTimer(settings) {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return baseTimer(settings);
    const parsed = JSON.parse(raw);
    if (parsed?.v !== 1 || !parsed?.state) return baseTimer(settings);
    const timer = { ...baseTimer(settings), ...parsed.state };
    if (timer.status === 'running' && timer.endsAt) {
      const remaining = Math.ceil((timer.endsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        timer.status = 'finished';
        timer.remainingSec = 0;
        timer.finishedAt = timer.endsAt;
      } else {
        timer.remainingSec = remaining;
      }
    }
    return timer;
  } catch {
    return baseTimer(settings);
  }
}

function notify(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Notifications are optional.
    }
  }
}

export function TimerProvider({ children }) {
  const { state, dispatch } = useApp();
  const { push } = useToast();
  const { settings, categories } = state;
  const [timer, setTimer] = useState(() => loadTimer(settings));
  const timerRef = useRef(timer);

  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  useEffect(() => {
    try {
      localStorage.setItem(TIMER_KEY, JSON.stringify({ v: 1, state: timer }));
    } catch {
      // Timer persistence is a convenience; the session data is separate.
    }
  }, [timer]);

  useEffect(() => {
    setTimer((current) => {
      if (current.status !== 'idle') return current;
      const seconds = modeMinutes(current.mode, settings) * 60;
      if (current.durationSec === seconds && current.remainingSec === seconds) {
        return current;
      }
      return { ...current, durationSec: seconds, remainingSec: seconds };
    });
  }, [settings]);

  useEffect(() => {
    if (timer.status !== 'running' || !timer.endsAt) return undefined;

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((timer.endsAt - Date.now()) / 1000),
      );
      setTimer((current) =>
        current.status === 'running'
          ? { ...current, remainingSec: remaining }
          : current,
      );
      if (remaining <= 0) {
        setTimer((current) =>
          current.status === 'running'
            ? {
                ...current,
                status: 'finished',
                remainingSec: 0,
                finishedAt: Date.now(),
              }
            : current,
        );
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [timer.status, timer.endsAt]);

  useEffect(() => {
    if (timer.status !== 'finished' || timer.saved) return;

    const endedAt = timer.finishedAt || Date.now();
    const startedAt =
      timer.startedAt || new Date(endedAt - timer.durationSec * 1000).toISOString();

    if (timer.mode === 'focus') {
      const categoryId = timer.categoryId || categories[0]?.id;
      if (categoryId) {
        dispatch({
          type: 'ADD_SESSION',
          session: {
            id: `session-${timer.startedAt || endedAt}`,
            taskId: timer.taskId || null,
            categoryId,
            type: 'focus',
            date: toDateKey(new Date(startedAt)),
            startedAt,
            endedAt: new Date(endedAt).toISOString(),
            plannedMin: Math.round(timer.durationSec / 60),
            actualSec: timer.durationSec,
            completed: true,
            distractions: timer.distractions,
            note: timer.note.trim(),
            quality: timer.quality || null,
          },
        });
        push('Session saved.', 'success');
      }
    } else {
      push('Break over. Ready for another focus block?', 'info');
    }

    if (settings.sound) playChime();
    if (settings.notifications) {
      notify(
        timer.mode === 'focus' ? 'Focus session complete' : 'Break over',
        timer.mode === 'focus'
          ? `${formatClock(timer.durationSec)} focused. Take a short break.`
          : 'Start the next focus block when you are ready.',
      );
    }

    setTimer((current) => ({ ...current, saved: true }));
  }, [
    timer.status,
    timer.saved,
    timer.mode,
    timer.startedAt,
    timer.durationSec,
    timer.finishedAt,
    timer.taskId,
    timer.categoryId,
    timer.distractions,
    timer.note,
    timer.quality,
    categories,
    dispatch,
    push,
    settings.sound,
    settings.notifications,
  ]);

  const start = useCallback(
    (nextMode = 'focus') => {
      const minutes = modeMinutes(nextMode, settings);
      setTimer((current) => ({
        ...current,
        mode: nextMode,
        status: 'running',
        durationSec: minutes * 60,
        remainingSec: minutes * 60,
        endsAt: Date.now() + minutes * 60 * 1000,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        saved: false,
        distractions: [],
        note: '',
        quality: 0,
        categoryId:
          nextMode === 'focus'
            ? current.categoryId || categories[0]?.id || ''
            : current.categoryId,
      }));
    },
    [settings, categories],
  );

  const pause = useCallback(() => {
    setTimer((current) => {
      if (current.status !== 'running') return current;
      const remaining = Math.max(
        0,
        Math.ceil((current.endsAt - Date.now()) / 1000),
      );
      return {
        ...current,
        status: 'paused',
        remainingSec: remaining,
        endsAt: null,
      };
    });
  }, []);

  const resume = useCallback(() => {
    setTimer((current) =>
      current.status === 'paused'
        ? {
            ...current,
            status: 'running',
            endsAt: Date.now() + current.remainingSec * 1000,
          }
        : current,
    );
  }, []);

  const reset = useCallback(() => {
    setTimer((current) => {
      const minutes = modeMinutes(current.mode, settings);
      return {
        ...current,
        status: 'idle',
        durationSec: minutes * 60,
        remainingSec: minutes * 60,
        endsAt: null,
        startedAt: null,
        finishedAt: null,
        saved: false,
        distractions: [],
        note: '',
        quality: 0,
      };
    });
  }, [settings]);

  const setMode = useCallback(
    (mode) => {
      setTimer((current) => {
        if (current.status === 'running' || current.status === 'paused') {
          return current;
        }
        const minutes = modeMinutes(mode, settings);
        return {
          ...current,
          mode,
          status: 'idle',
          durationSec: minutes * 60,
          remainingSec: minutes * 60,
          endsAt: null,
          startedAt: null,
          finishedAt: null,
          saved: false,
        };
      });
    },
    [settings],
  );

  const selectTask = useCallback((task) => {
    setTimer((current) => ({
      ...current,
      taskId: task?.id || '',
      categoryId: task?.categoryId || current.categoryId,
    }));
  }, []);

  const selectCategory = useCallback((categoryId) => {
    setTimer((current) => ({
      ...current,
      categoryId,
      taskId: '',
    }));
  }, []);

  const addDistraction = useCallback((type) => {
    setTimer((current) => ({
      ...current,
      distractions: [
        ...current.distractions,
        { at: new Date().toISOString(), type },
      ],
    }));
  }, []);

  const removeDistraction = useCallback((index) => {
    setTimer((current) => ({
      ...current,
      distractions: current.distractions.filter((_, position) => position !== index),
    }));
  }, []);

  const setNote = useCallback((note) => {
    setTimer((current) => ({ ...current, note }));
  }, []);

  const setQuality = useCallback((quality) => {
    setTimer((current) => ({ ...current, quality }));
  }, []);

  const endEarly = useCallback(() => {
    const current = timerRef.current;
    if (current.status !== 'running' && current.status !== 'paused') return;

    const remaining =
      current.status === 'running' && current.endsAt
        ? Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000))
        : current.remainingSec;
    const actualSec = Math.max(0, current.durationSec - remaining);
    const endedAt = Date.now();
    const startedAt =
      current.startedAt ||
      new Date(endedAt - actualSec * 1000).toISOString();
    const categoryId = current.categoryId || categories[0]?.id;

    if (current.mode === 'focus' && actualSec >= 60 && categoryId) {
      dispatch({
        type: 'ADD_SESSION',
        session: {
          id: `session-${current.startedAt || endedAt}`,
          taskId: current.taskId || null,
          categoryId,
          type: 'focus',
          date: toDateKey(new Date(startedAt)),
          startedAt,
          endedAt: new Date(endedAt).toISOString(),
          plannedMin: Math.round(current.durationSec / 60),
          actualSec,
          completed: false,
          distractions: current.distractions,
          note: current.note.trim(),
          quality: current.quality || null,
        },
      });
      push(`Saved ${formatClock(actualSec)} of focus.`, 'success');
    } else if (current.mode === 'focus') {
      push('Session discarded. Under one minute is not counted.', 'info');
    }

    const minutes = modeMinutes(current.mode, settings);
    setTimer((previous) => ({
      ...previous,
      status: 'idle',
      durationSec: minutes * 60,
      remainingSec: minutes * 60,
      endsAt: null,
      startedAt: null,
      finishedAt: null,
      saved: false,
      distractions: [],
      note: '',
      quality: 0,
    }));
  }, [categories, dispatch, push, settings]);

  const skip = useCallback(() => {
    if (timerRef.current.mode === 'focus') {
      endEarly();
      return;
    }
    setTimer((current) => ({
      ...current,
      mode: 'focus',
      status: 'idle',
      durationSec: settings.focusMin * 60,
      remainingSec: settings.focusMin * 60,
      endsAt: null,
      startedAt: null,
      finishedAt: null,
      saved: false,
    }));
  }, [endEarly, settings.focusMin]);

  const toggle = useCallback(() => {
    const current = timerRef.current;
    if (current.status === 'running') pause();
    else if (current.status === 'paused') resume();
    else start(current.mode);
  }, [pause, resume, start]);

  const value = {
    ...timer,
    isActive: timer.status === 'running' || timer.status === 'paused',
    start,
    pause,
    resume,
    reset,
    setMode,
    selectTask,
    selectCategory,
    addDistraction,
    removeDistraction,
    setNote,
    setQuality,
    endEarly,
    skip,
    toggle,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useTimer must be used inside TimerProvider');
  return context;
}
