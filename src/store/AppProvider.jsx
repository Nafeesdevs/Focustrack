import { createContext, useContext, useEffect, useReducer } from 'react';
import { reducer } from './reducer';
import { loadData, saveData } from '../utils/storage';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadData);

  useEffect(() => {
    try {
      saveData(state);
    } catch (error) {
      console.warn('Could not save FocusTrack data. Browser storage may be full.', error);
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme;
  }, [state.settings.theme]);

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
