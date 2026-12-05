import { emptyState, defaultCategories, defaultSettings } from './defaults';
import { seedState } from '../data/seed';

function normaliseTask(task) {
  const next = { ...task };
  if (next.status === 'completed' && !next.completedAt) {
    next.completedAt = new Date().toISOString();
  }
  if (next.status !== 'completed') {
    next.completedAt = null;
  }
  return next;
}

export function reducer(state, action) {
  switch (action.type) {
    case 'ADD_TASK':
      return { ...state, tasks: [action.task, ...state.tasks] };

    case 'UPDATE_TASK': {
      const next = normaliseTask(action.task);
      return {
        ...state,
        tasks: state.tasks.map((task) => (task.id === next.id ? next : task)),
      };
    }

    case 'SET_TASK_STATUS':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id
            ? normaliseTask({
                ...task,
                status: action.status,
                completedAt:
                  action.status === 'completed'
                    ? task.completedAt || new Date().toISOString()
                    : null,
              })
            : task,
        ),
      };

    case 'DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== action.id),
        sessions: state.sessions.map((session) =>
          session.taskId === action.id ? { ...session, taskId: null } : session,
        ),
      };

    case 'ADD_SESSION':
      if (state.sessions.some((session) => session.id === action.session.id)) {
        return state;
      }
      return { ...state, sessions: [action.session, ...state.sessions] };

    case 'UPDATE_SESSION':
      return {
        ...state,
        sessions: state.sessions.map((session) =>
          session.id === action.session.id ? action.session : session,
        ),
      };

    case 'DELETE_SESSION':
      return {
        ...state,
        sessions: state.sessions.filter((session) => session.id !== action.id),
      };

    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.goal] };

    case 'UPDATE_GOAL':
      return {
        ...state,
        goals: state.goals.map((goal) =>
          goal.id === action.goal.id ? action.goal : goal,
        ),
      };

    case 'DELETE_GOAL':
      return {
        ...state,
        goals: state.goals.filter((goal) => goal.id !== action.id),
      };

    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.category] };

    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map((category) =>
          category.id === action.category.id ? action.category : category,
        ),
      };

    case 'DELETE_CATEGORY': {
      const remaining = state.categories.filter(
        (category) => category.id !== action.id,
      );
      const fallback = remaining[0]?.id || defaultCategories[0].id;

      return {
        ...state,
        categories: remaining.length ? remaining : emptyState().categories,
        tasks: state.tasks.map((task) =>
          task.categoryId === action.id ? { ...task, categoryId: fallback } : task,
        ),
        sessions: state.sessions.map((session) =>
          session.categoryId === action.id
            ? { ...session, categoryId: fallback }
            : session,
        ),
        goals: state.goals.map((goal) =>
          goal.categoryId === action.id ? { ...goal, categoryId: null } : goal,
        ),
      };
    }

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.settings },
      };

    case 'IMPORT_DATA': {
      const imported = action.data || {};
      return {
        ...emptyState(),
        ...imported,
        categories:
          Array.isArray(imported.categories) && imported.categories.length
            ? imported.categories
            : emptyState().categories,
        tasks: Array.isArray(imported.tasks) ? imported.tasks : [],
        sessions: Array.isArray(imported.sessions) ? imported.sessions : [],
        goals: Array.isArray(imported.goals) ? imported.goals : [],
        settings: { ...defaultSettings, ...(imported.settings || {}) },
      };
    }

    case 'CLEAR_DATA':
      return emptyState();

    case 'RESTORE_DEMO':
      return seedState();

    default:
      return state;
  }
}
