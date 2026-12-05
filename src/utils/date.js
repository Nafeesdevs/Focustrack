const pad = (value) => String(value).padStart(2, '0');

export const MS_DAY = 86400000;

export function toDateKey(value = new Date()) {
  const date = new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function startOfDay(value = new Date()) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addDays(value, amount) {
  const date = new Date(value);
  date.setDate(date.getDate() + amount);
  return date;
}

export function addMonths(value, amount) {
  const date = new Date(value);
  date.setMonth(date.getMonth() + amount);
  return date;
}

export function startOfWeek(value = new Date(), weekStartsOn = 1) {
  const date = startOfDay(value);
  const diff = (date.getDay() - weekStartsOn + 7) % 7;
  return addDays(date, -diff);
}

export function endOfWeek(value = new Date(), weekStartsOn = 1) {
  return addDays(startOfWeek(value, weekStartsOn), 7);
}

export function startOfMonth(value = new Date()) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(value = new Date()) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

export function daysBetween(start, end) {
  return Math.max(1, Math.round((startOfDay(end) - startOfDay(start)) / MS_DAY));
}

export function eachDay(start, end) {
  const days = [];
  let cursor = startOfDay(start);
  const limit = startOfDay(end);
  while (cursor < limit) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function isToday(value) {
  return toDateKey(value) === toDateKey(new Date());
}

export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total < 60) return `${total}m`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(secs)}`;
  return `${pad(minutes)}:${pad(secs)}`;
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value = new Date(), options = {}) {
  return new Date(value).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...options,
  });
}

export function formatDateKey(key, options = {}) {
  return formatDate(fromDateKey(key), options);
}

export function formatWeekday(value, options = { weekday: 'short' }) {
  return new Date(value).toLocaleDateString('en-GB', options);
}

function asLocalDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return fromDateKey(value);
  }
  return new Date(value);
}

export function formatShortDate(value) {
  return asLocalDate(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function toTimeInput(value) {
  const date = new Date(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeInputs(dateKey, time) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function relativeDayLabel(key) {
  const today = toDateKey(new Date());
  const yesterday = toDateKey(addDays(new Date(), -1));
  if (key === today) return 'Today';
  if (key === yesterday) return 'Yesterday';
  return formatDateKey(key, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function isoAt(value, hour, minute = 0) {
  const date = new Date(value);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}
