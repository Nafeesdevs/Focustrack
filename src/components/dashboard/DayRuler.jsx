import { formatDuration, formatTime, toDateKey } from '../../utils/date';

const BASE_START_HOUR = 6;
const BASE_END_HOUR = 22;
const HOUR_MARKS = [6, 9, 12, 15, 18, 21];

export default function DayRuler({ sessions, categories, date = new Date() }) {
  const now = new Date();
  const isCurrentDay = toDateKey(date) === toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const categoryMap = new Map(categories.map((category) => [category.id, category]));

  const bounds = sessions.reduce(
    (acc, session) => {
      const start = new Date(session.startedAt);
      const end = new Date(session.endedAt);
      const startMinutes = start.getHours() * 60 + start.getMinutes();
      const endMinutes =
        startMinutes + Math.max(1, (end.getTime() - start.getTime()) / 60000);
      return {
        min: Math.min(acc.min, startMinutes),
        max: Math.max(acc.max, endMinutes),
      };
    },
    { min: BASE_START_HOUR * 60, max: BASE_END_HOUR * 60 },
  );

  const startHour = Math.floor(
    Math.max(0, Math.min(BASE_START_HOUR * 60, bounds.min)) / 60,
  );
  const endHour = Math.ceil(
    Math.min(24 * 60, Math.max(BASE_END_HOUR * 60, bounds.max)) / 60,
  );
  const rangeMinutes = (endHour - startHour) * 60;

  const hourMarks = HOUR_MARKS.filter(
    (hour) => hour > startHour && hour < endHour,
  );
  hourMarks.unshift(startHour);

  const nowPct = ((nowMinutes - startHour * 60) / rangeMinutes) * 100;
  const nowOverlapsLabel = hourMarks.some(
    (hour) =>
      Math.abs(
        nowPct - ((hour - startHour) / (endHour - startHour)) * 100,
      ) < 8,
  );

  const blocks = sessions
    .map((session) => {
      const start = new Date(session.startedAt);
      const end = new Date(session.endedAt);
      const startMinutes = start.getHours() * 60 + start.getMinutes();
      const endMinutes =
        startMinutes + Math.max(1, (end.getTime() - start.getTime()) / 60000);
      const clampedStart = Math.max(startHour * 60, Math.min(endHour * 60, startMinutes));
      const clampedEnd = Math.max(startHour * 60, Math.min(endHour * 60, endMinutes));
      if (clampedEnd <= clampedStart) return null;

      const category = categoryMap.get(session.categoryId);
      return {
        ...session,
        left: ((clampedStart - startHour * 60) / rangeMinutes) * 100,
        width: Math.max(0.6, ((clampedEnd - clampedStart) / rangeMinutes) * 100),
        color: category?.color || 'var(--rest)',
        categoryName: category?.name || 'Uncategorised',
      };
    })
    .filter(Boolean);

  return (
    <section className="day-ruler dash-card" aria-label="Focus timeline for the day">
      <div className="ruler-head">
        <h2 className="card-title">Day timeline</h2>
        <span className="muted">
          {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'} ·{' '}
          {formatDuration(
            sessions.reduce((sum, session) => sum + (session.actualSec || 0) / 60, 0),
          )}
        </span>
      </div>

      <div className="ruler-track">
        <div className="ruler-labels" aria-hidden="true">
          {hourMarks.map((hour) => (
            <span
              key={hour}
              style={{
                left: `${((hour - startHour) / (endHour - startHour)) * 100}%`,
              }}
            >
              {hour}:00
            </span>
          ))}
        </div>

        {blocks.map((block) => (
          <div
            key={block.id}
            className="session-block"
            style={{
              left: `${block.left}%`,
              width: `${block.width}%`,
              background: block.color,
            }}
            title={`${block.categoryName} · ${formatDuration(
              (block.actualSec || 0) / 60,
            )} · ${formatTime(block.startedAt)}`}
            role="img"
            aria-label={`${block.categoryName}, ${formatDuration(
              (block.actualSec || 0) / 60,
            )}, starting ${formatTime(block.startedAt)}`}
            tabIndex={0}
          />
        ))}

        {isCurrentDay && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60 ? (
          <div
            className="now-marker"
            style={{
              left: `${nowPct}%`,
            }}
            title="Current time"
            aria-label="Current time"
          >
            {nowOverlapsLabel ? null : <span>now</span>}
          </div>
        ) : null}

        {blocks.length === 0 ? (
          <p className="ruler-empty">
            No focus blocks yet. Start a session to mark the day.
          </p>
        ) : null}
      </div>

      <div className="ruler-legend">
        {categories.map((category) => (
          <span key={category.id}>
            <i className="dot" style={{ background: category.color }} />
            {category.name}
          </span>
        ))}
      </div>
    </section>
  );
}
