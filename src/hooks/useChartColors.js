import { useApp } from '../store/AppProvider';

export function useChartColors() {
  const { state } = useApp();
  const dark = state.settings.theme === 'dark';

  return {
    rule: dark ? '#1e2224' : '#e4e7ec',
    ink: dark ? '#98a2b3' : '#667085',
    signal: dark ? '#ff5c52' : '#f04438',
    rest: dark ? '#34d399' : '#12b981',
    goal: dark ? '#fbbf24' : '#f5a623',
    pink: dark ? '#ff7aa8' : '#ff3d8b',
    paper: dark ? '#050607' : '#f2f3f7',
    barFrom: dark ? '#8ea1ff' : '#5b7cff',
    barTo: dark ? '#3355ff' : '#3355ff',
    cursor: dark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(51, 85, 255, 0.05)',
  };
}
