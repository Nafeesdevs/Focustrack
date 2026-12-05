export const defaultCategories = [
  { id: 'cat-work', name: 'Work', color: '#3355FF', weeklyTargetMin: 600 },
  { id: 'cat-study', name: 'Study', color: '#12B981', weeklyTargetMin: 480 },
  { id: 'cat-admin', name: 'Admin', color: '#F5A623', weeklyTargetMin: 180 },
  { id: 'cat-personal', name: 'Personal', color: '#FF3D8B', weeklyTargetMin: 240 },
];

export const defaultSettings = {
  name: 'Alex',
  focusMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakEvery: 4,
  weekStartsOn: 1,
  theme: 'light',
  notifications: false,
  sound: true,
};

export function emptyState() {
  return {
    version: 1,
    categories: defaultCategories.map((category) => ({ ...category })),
    tasks: [],
    sessions: [],
    goals: [],
    settings: { ...defaultSettings },
  };
}
