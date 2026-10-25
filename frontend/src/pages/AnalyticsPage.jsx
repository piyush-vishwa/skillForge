import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CalendarRange, CheckCircle2, Clock, PieChart, TrendingUp } from 'lucide-react';
import StatCard from '../components/dashboard/StatCard.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as analyticsService from '../services/analyticsService.js';
import { ACCENT_OPTIONS, CHART_COLORS } from '../utils/constants.js';
import { formatDateKey } from '../utils/dates.js';
import { formatHours, pluralize } from '../utils/formatters.js';
import { useState } from 'react';

const RANGES = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '365d', label: '1 year' },
];

const RANGE_LABELS = { '7d': 'last 7 days', '30d': 'last 30 days', '90d': 'last 90 days', '365d': 'last year' };

const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 12 };
const TOOLTIP_STYLE = {
  background: '#0b1120',
  border: '1px solid #1e2a47',
  borderRadius: 12,
  color: '#e2e8f0',
  fontSize: 12,
};
const TOOLTIP_LABEL_STYLE = { color: '#c4b5fd', fontWeight: 600 };

const hoursFormatter = (value) => (value === null || value === undefined ? 'Not tracked' : formatHours(value));

// One chart card with its own loading, error and empty states.
function ChartSection({ title, subtitle, icon, query, hasData, emptyTitle, emptyText, height = 'h-64', children }) {
  const { data, loading, error, reload } = query;

  return (
    <Card title={title} subtitle={subtitle} icon={icon}>
      {loading && !data && <Skeleton className={`${height} w-full`} />}
      {error && !data && <ErrorState compact message={error} onRetry={() => reload()} />}
      {data && !hasData && <EmptyState compact icon={icon} title={emptyTitle} description={emptyText} />}
      {data && hasData && (
        <div className={`${height} w-full transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState('30d');

  const accent =
    ACCENT_OPTIONS.find((option) => option.value === user?.preferences?.accent)?.swatch || CHART_COLORS.primary;

  const summary = useFetch(() => analyticsService.getSummary(range), [range]);
  const byTopic = useFetch(() => analyticsService.getByTopic(range), [range]);
  const goalStats = useFetch(() => analyticsService.getGoalStats(range), [range]);
  const weekly = useFetch(() => analyticsService.getWeekly(8), []);
  const monthly = useFetch(() => analyticsService.getMonthly(6), []);

  const s = summary.data;
  const totals = s?.totals;
  const failed = Boolean(summary.error) && !s;
  const rangeLabel = RANGE_LABELS[range];

  let totalDescription = '';
  if (s) {
    if (s.previous) {
      const sign = s.previous.change >= 0 ? '+' : '';
      totalDescription = `${sign}${formatHours(Math.abs(s.previous.change))} ${
        s.previous.change >= 0 ? 'more' : 'less'
      } than the previous period (${sign}${s.previous.percentChange}%)`;
    } else {
      totalDescription = `Study time in the ${rangeLabel}`;
    }
  }

  const g = goalStats.data;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Analytics"
        description="Charts built from your own study history."
        actions={
          <div role="group" aria-label="Time range" className="inline-flex rounded-xl border border-line bg-navy-900 p-1">
            {RANGES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRange(option.value)}
                aria-pressed={range === option.value}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  range === option.value
                    ? 'bg-accent-500/20 text-white ring-1 ring-inset ring-accent-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Clock}
          tone="violet"
          label="Total study time"
          value={totals ? formatHours(totals.hours) : ''}
          description={totalDescription}
          loading={summary.loading && !s}
          unavailable={failed}
        />
        <StatCard
          icon={BarChart3}
          tone="blue"
          label="Sessions"
          value={totals ? totals.sessions : ''}
          description={
            totals
              ? totals.avgHoursPerActiveDay !== null
                ? `${formatHours(totals.avgHoursPerActiveDay)} per active day`
                : 'No sessions in this period'
              : ''
          }
          loading={summary.loading && !s}
          unavailable={failed}
        />
        <StatCard
          icon={CalendarRange}
          tone="green"
          label="Active days"
          value={totals ? totals.activeDays : ''}
          suffix={totals ? `/ ${totals.trackedDays}` : undefined}
          description={
            totals
              ? totals.trackedDays < s.days
                ? `Tracking started ${formatDateKey(s.trackingStartKey)}`
                : 'Days with any study time'
              : ''
          }
          loading={summary.loading && !s}
          unavailable={failed}
        />
        <StatCard
          icon={TrendingUp}
          tone="orange"
          label="Best day"
          value={totals?.bestDay ? formatHours(totals.bestDay.hours) : totals ? '-' : ''}
          description={
            totals
              ? totals.bestDay
                ? formatDateKey(totals.bestDay.dateKey, { weekday: 'short', day: 'numeric', month: 'short' })
                : 'No study yet in this period'
              : ''
          }
          loading={summary.loading && !s}
          unavailable={failed}
        />
      </div>

      <div className="mt-6 space-y-6">
        <ChartSection
          title="Study time over time"
          subtitle={`Hours per day with a 7-day average · ${rangeLabel}`}
          icon={TrendingUp}
          query={summary}
          hasData={Boolean(s?.hasData)}
          emptyTitle="No study time in this period"
          emptyText="Log a study session and your trend will appear here."
          height="h-72"
        >
          <ComposedChart data={s?.points || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="sf-an-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
                <stop offset="100%" stopColor={accent} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="dateKey"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              minTickGap={28}
              tickFormatter={(key) => formatDateKey(key)}
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(value) => `${value}h`}
              domain={[0, (dataMax) => Math.max(1, Math.ceil(dataMax))]}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              labelFormatter={(key) => formatDateKey(key, { weekday: 'short', day: 'numeric', month: 'short' })}
              formatter={(value, name) => [hoursFormatter(value), name]}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
            <Area
              type="monotone"
              dataKey="hours"
              name="Daily hours"
              stroke={accent}
              strokeWidth={2}
              fill="url(#sf-an-area)"
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="avg7"
              name="7-day average"
              stroke={CHART_COLORS.orange}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              connectNulls={false}
            />
          </ComposedChart>
        </ChartSection>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartSection
            title="Study time by topic"
            subtitle={byTopic.data ? `${formatHours(byTopic.data.totalHours)} total · ${rangeLabel}` : rangeLabel}
            icon={PieChart}
            query={byTopic}
            hasData={Boolean(byTopic.data?.hasData)}
            emptyTitle="No topic data"
            emptyText="Study time is grouped by topic once you log sessions."
            height="h-72"
          >
            <BarChart
              data={byTopic.data?.topics || []}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" horizontal={false} />
              <XAxis
                type="number"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `${value}h`}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={92}
              />
              <Tooltip
                cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                formatter={(value, name, item) => [
                  `${formatHours(value)} (${item.payload.percent}%)`,
                  pluralize(item.payload.sessions, 'session'),
                ]}
              />
              <Bar dataKey="hours" radius={[0, 6, 6, 0]} maxBarSize={26}>
                {(byTopic.data?.topics || []).map((topic) => (
                  <Cell key={topic.id} fill={topic.color} />
                ))}
              </Bar>
            </BarChart>
          </ChartSection>

          <ChartSection
            title="Weekly productivity"
            subtitle="Hours per week (Monday to Sunday), last 8 weeks"
            icon={CalendarRange}
            query={weekly}
            hasData={Boolean(weekly.data?.hasData)}
            emptyTitle="No weekly data yet"
            emptyText="Weekly totals appear after you log study time."
            height="h-72"
          >
            <BarChart data={weekly.data?.series || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="weekStart"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                tickFormatter={(key) => formatDateKey(key)}
              />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(value) => `${value}h`}
                domain={[0, (dataMax) => Math.max(weekly.data?.weeklyGoalHours || 1, Math.ceil(dataMax))]}
              />
              <Tooltip
                cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                labelFormatter={(key) => `Week of ${formatDateKey(key)}`}
                formatter={(value) => [hoursFormatter(value), 'Study time']}
              />
              {weekly.data?.weeklyGoalHours ? (
                <ReferenceLine
                  y={weekly.data.weeklyGoalHours}
                  stroke={CHART_COLORS.green}
                  strokeDasharray="5 4"
                  label={{ value: 'Weekly goal', fill: CHART_COLORS.green, fontSize: 11, position: 'insideTopRight' }}
                />
              ) : null}
              <Bar dataKey="hours" fill={accent} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ChartSection>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartSection
            title="Monthly activity"
            subtitle="Hours per month, last 6 months"
            icon={CalendarRange}
            query={monthly}
            hasData={Boolean(monthly.data?.hasData)}
            emptyTitle="No monthly data yet"
            emptyText="Monthly totals appear after you log study time."
          >
            <BarChart data={monthly.data?.series || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(value) => `${value}h`}
              />
              <Tooltip
                cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                formatter={(value, name, item) => [
                  value === null ? 'Not tracked' : `${formatHours(value)} · ${pluralize(item.payload.activeDays || 0, 'active day')}`,
                  'Study time',
                ]}
              />
              <Bar dataKey="hours" fill={CHART_COLORS.blue} radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ChartSection>

          <ChartSection
            title="Average hours by weekday"
            subtitle="Only days since you started tracking are counted"
            icon={BarChart3}
            query={weekly}
            hasData={Boolean(weekly.data?.hasData)}
            emptyTitle="No weekday data yet"
            emptyText="Your most productive weekdays show up here."
          >
            <BarChart data={weekly.data?.weekdays || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(value) => `${value}h`}
              />
              <Tooltip
                cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                formatter={(value, name, item) => [
                  value === null ? 'Not tracked' : `${formatHours(value)} average`,
                  pluralize(item.payload.trackedDays, 'tracked day'),
                ]}
              />
              <Bar dataKey="avgHours" fill={CHART_COLORS.green} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ChartSection>
        </div>

        <Card title="Goal completion" subtitle={rangeLabel} icon={CheckCircle2}>
          {goalStats.loading && !g && <Skeleton className="h-64 w-full" />}
          {goalStats.error && !g && <ErrorState compact message={goalStats.error} onRetry={() => goalStats.reload()} />}

          {g && (
            <div className="grid gap-6 lg:grid-cols-3">
              <dl className="grid grid-cols-2 content-start gap-4 lg:grid-cols-1">
                <div>
                  <dt className="text-xs text-slate-500">Completion rate</dt>
                  <dd className="mt-0.5 text-2xl font-bold tabular-nums text-white">
                    {g.completionRate === null ? '-' : `${g.completionRate}%`}
                  </dd>
                  <dd className="text-xs text-slate-500">of active and completed goals</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Completed in period</dt>
                  <dd className="mt-0.5 text-2xl font-bold tabular-nums text-white">{g.completedInRange}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Created in period</dt>
                  <dd className="mt-0.5 text-2xl font-bold tabular-nums text-white">{g.createdInRange}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">All goals</dt>
                  <dd className="mt-0.5 text-sm text-slate-300">
                    {g.statusCounts.active} active · {g.statusCounts.completed} completed · {g.statusCounts.archived}{' '}
                    archived
                  </dd>
                </div>
              </dl>

              <div className="lg:col-span-2">
                {g.completedInRange === 0 && g.createdInRange === 0 ? (
                  <EmptyState
                    compact
                    icon={CheckCircle2}
                    title="No goal activity in this period"
                    description="Create and complete goals to see them charted by week."
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={`Bar chart of goals created and completed per week. ${g.completedInRange} completed, ${g.createdInRange} created.`}
                    className="h-64 w-full"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={g.series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="weekStart"
                          tick={AXIS_TICK}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={20}
                          tickFormatter={(key) => formatDateKey(key)}
                        />
                        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
                        <Tooltip
                          cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                          contentStyle={TOOLTIP_STYLE}
                          labelStyle={TOOLTIP_LABEL_STYLE}
                          labelFormatter={(key) => `Week of ${formatDateKey(key)}`}
                          formatter={(value, name) => [value === null ? 'Not tracked' : value, name]}
                        />
                        <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                        <Bar dataKey="created" name="Created" fill={CHART_COLORS.blue} radius={[4, 4, 0, 0]} maxBarSize={22} />
                        <Bar dataKey="completed" name="Completed" fill={CHART_COLORS.green} radius={[4, 4, 0, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}