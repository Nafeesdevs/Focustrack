import { formatDuration } from '../../utils/date';

export default function GoalMeter({
  label,
  current = 0,
  target = 0,
  unit = 'min',
  showValues = true,
  tone = 'goal',
}) {
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  const format = unit === 'min' ? formatDuration : (value) => String(Math.round(value));

  return (
    <div className={`goal-meter ${pct >= 100 ? 'is-met' : ''}`}>
      <div className="goal-meter-head">
        <span>{label}</span>
        {showValues ? (
          <span className="num goal-meter-value">
            {format(current)} <span className="muted">of {format(target)}</span>
          </span>
        ) : null}
      </div>
      <div
        className="goal-meter-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <span
          className={`goal-meter-fill tone-${tone}`}
          style={{ width: `${pct}%` }}
        />
        <span className="goal-meter-needle" style={{ left: `${pct}%` }} />
      </div>
    </div>
  );
}
