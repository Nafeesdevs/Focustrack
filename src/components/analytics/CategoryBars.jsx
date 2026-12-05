import { formatDuration } from '../../utils/date';
import EmptyState from '../common/EmptyState';

export default function CategoryBars({ data }) {
  const total = data.reduce((sum, category) => sum + category.minutes, 0);

  if (!data.length || total === 0) {
    return (
      <EmptyState title="No category data in this period">
        Focus sessions are tagged by category, so the split appears here once you
        start tracking.
      </EmptyState>
    );
  }

  return (
    <div className="cat-bars">
      {data.map((category) => {
        const pct = (category.minutes / total) * 100;
        return (
          <div className="cat-row" key={category.id}>
            <span className="cat-name">
              <i className="dot" style={{ background: category.color }} />
              {category.name}
            </span>
            <span className="cat-track" aria-hidden="true">
              <span
                className="cat-fill"
                style={{ width: `${pct}%`, background: category.color }}
              />
            </span>
            <span className="num cat-value">
              {formatDuration(category.minutes)}
              <span className="muted"> {Math.round(pct)}%</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
