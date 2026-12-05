import { useId } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDuration } from '../../utils/date';
import { useChartColors } from '../../hooks/useChartColors';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span className="num">{formatDuration(payload[0].value)}</span>
    </div>
  );
}

export default function WeekChart({ data, height = 260, tickInterval = 0 }) {
  const colors = useChartColors();
  const rawId = useId();
  const gradientId = `bar-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const total = data.reduce((sum, day) => sum + day.minutes, 0);

  return (
    <div
      className="chart-wrap"
      style={{ height }}
      role="img"
      aria-label={`Focus minutes by day. Total ${formatDuration(total)}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.barFrom} />
              <stop offset="100%" stopColor={colors.barTo} stopOpacity={0.62} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke={colors.rule}
            strokeDasharray="2 5"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: colors.rule }}
            tick={{ fontSize: 11, fill: colors.ink }}
            tickMargin={9}
            interval={tickInterval}
          />
          <YAxis
            width={44}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.ink }}
            tickFormatter={(value) => formatDuration(value).replace(' ', '')}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: colors.cursor }}
          />
          <Bar
            dataKey="minutes"
            fill={`url(#${gradientId})`}
            radius={[6, 6, 2, 2]}
            maxBarSize={40}
            background={{ fill: colors.cursor, radius: 6 }}
            isAnimationActive
            animationDuration={950}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
