import { seedState } from '../data/seed';

export const DATA_KEY = 'focustrack.data.v1';

export function loadData() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (parsed?.version === 1 && parsed.data) {
      return parsed.data;
    }
  } catch (error) {
    console.warn('Could not load saved FocusTrack data.', error);
  }
  return seedState();
}

export function saveData(state) {
  localStorage.setItem(DATA_KEY, JSON.stringify({ version: 1, data: state }));
}
