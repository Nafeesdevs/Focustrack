import {
  addDays,
  eachDay,
  formatDuration,
  formatShortDate,
  startOfDay,
  startOfWeek,
  toDateKey,
} from '../../utils/date';

export default function Heatmap({ sessions, target = 180, weeks = 14 }) {
  const today = startOfDay(new Date());
  const start = startOfWeek(addDays(today, -(weeks - 1) * 7), 1);
  const end = addDays(start, weeks * 7);
  const days = eachDay(start, end);

  const minutesByDate = new Map();
  sessions.forEach((session) => {
    minutesByDate.set(
      session.date,
      (minutesByDate.get(session.date) || 0) + (session.actualSec || 0) / 60,
    );
  });

  const levelFor = (minutes) => {
    if (minutes <= 0) return 0;
    if (minutes < target * 0.25) return 1;
    if (minutes < target * 0.5) return 2;
    if (minutes < target) return 3;
    return 4;
  };

  return (
    <div className="heatmap-block">
      <div
        className="heatmap"
        style={{ gridTemplateColumns: `repeat(${weeks}, 12px)` }}
        role="img"
        aria-label="Focus minutes heatmap for the last fourteen weeks"
      >
        {days.map((day) => {
          const key = toDateKey(day);
          const future = day > today;
          const minutes = minutesByDate.get(key) || 0;
          return (
            <span
              key={key}
              className={`heat-cell ${future ? 'is-future' : ''}`}
              data-level={future ? 0 : levelFor(minutes)}
              title={`${formatShortDate(day)}: ${formatDuration(minutes)} focused`}
              aria-label={`${formatShortDate(day)}: ${formatDuration(minutes)} focused`}
            />
          );
        })}
      </div>
      <div className="heat-legend" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <i key={level} data-level={level} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
