import { useId, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import useFetch from '../../hooks/useFetch.js';
import { getChart } from '../../services/dashboardService.js';
import { ACCENT_OPTIONS, CHART_COLORS } from '../../utils/constants.js';
import { formatDateKey } from '../../utils/dates.js';
import { formatHours, pluralize } from '../../utils/formatters.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

const RANGE_OPTIONS = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
];

const METRIC_OPTIONS = [
  { value: 'hours', label: 'Study hours' },
  { value: 'topics', label: 'Completed topics' },
];

function Segmented({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-line bg-navy-900 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            value === option.value
              ? 'bg-accent-500/20 text-white ring-1 ring-inset ring-accent-500/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ChartTooltip({ active, payload, metric }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  let body;
  if (point.isFuture) {
    body = <p className="text-xs text-slate-400">Upcoming day</p>;
  } else if (metric === 'hours') {
    body = (
      <>
        <p className="text-sm font-semibold text-white">{formatHours(point.hours)} studied</p>
        <p className="text-xs text-slate-400">{pluralize(point.sessions || 0, 'session')}</p>
      </>
    );
  } else {
    body = (
      <p className="text-sm font-semibold text-white">
        {pluralize(point.topicsCompleted || 0, 'topic')} completed
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-navy-900 px-3 py-2 shadow-xl">
      <p className="mb-0.5 text-xs font-medium text-accent-300">
        {formatDateKey(point.dateKey, { weekday: 'short', day: 'numeric', month: 'short' })}
      </p>
      {body}
    </div>
  );
}

// Learning Progress card. Loads its own data from GET /api/dashboard/chart.
// Both metrics come back in one response, so the Hours/Topics toggle needs no
// extra request. Future days are null, so the line stops at today instead of
// dropping to zero. Bump `refreshKey` to reload (for example after a session).
export default function LearningProgressChart({ refreshKey = 0 }) {
  const { user } = useAuth();
  const gradientId = `sf-area-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [range, setRange] = useState('week');
  const [metric, setMetric] = useState('hours');

  const { data, loading, error, reload } = useFetch(() => getChart(range), [range, refreshKey]);

  const color =
    ACCENT_OPTIONS.find((option) => option.value === user?.preferences?.accent)?.swatch ||
    CHART_COLORS.primary;

  const isHours = metric === 'hours';
  const dataKey = isHours ? 'hours' : 'topicsCompleted';
  const totals = data?.totals;

  let summary = '';
  if (totals) {
    summary = isHours
      ? `${formatHours(totals.hours)} studied across ${pluralize(totals.activeDays, 'active day')}`
      : `${pluralize(totals.topicsCompleted, 'topic')} completed`;
  }

  return (
    <Card title="Learning Progress" subtitle={summary || undefined} icon={TrendingUp}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Metric" value={metric} onChange={setMetric} options={METRIC_OPTIONS} />
        <Segmented label="Time range" value={range} onChange={setRange} options={RANGE_OPTIONS} />
      </div>

      {loading && !data && <Skeleton className="h-64 w-full sm:h-72" />}

      {error && !data && <ErrorState compact message={error} onRetry={() => reload()} />}

      {data && !data.hasData && (
        <EmptyState
          compact
          icon={BarChart3}
          title={range === 'week' ? 'No study logged this week' : 'No study logged this month'}
          description="Start a study session or log your study time, and your progress will appear here."
          action={
            <Button to="/progress" size="sm">
              Start studying
            </Button>
          }
        />
      )}

      {data && data.hasData && (
        <div
          role="img"
          aria-label={`Area chart of ${isHours ? 'study hours' : 'completed topics'} per day. ${summary}.`}
          className={`h-64 w-full transition-opacity sm:h-72 ${loading ? 'opacity-60' : ''}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.points} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                interval={range === 'month' ? 'preserveStartEnd' : 0}
                minTickGap={8}
              />
              <YAxis
                tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={isHours}
                domain={[0, (dataMax) => Math.max(isHours ? 1 : 1, Math.ceil(dataMax))]}
                tickFormatter={(value) => (isHours ? `${value}h` : value)}
                width={44}
              />
              <Tooltip
                content={<ChartTooltip metric={metric} />}
                cursor={{ stroke: color, strokeOpacity: 0.35 }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                connectNulls={false}
                dot={range === 'week' ? { r: 3, fill: color, strokeWidth: 0 } : false}
                activeDot={{ r: 5, fill: color, stroke: '#0b1120', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}