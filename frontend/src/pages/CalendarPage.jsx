import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import CalendarGrid from '../components/calendar/CalendarGrid.jsx';
import DayDetailsPanel from '../components/calendar/DayDetailsPanel.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as calendarService from '../services/calendarService.js';
import {
  addMonthsToKey,
  buildMonthGrid,
  formatMonthYear,
  isSameMonth,
  startOfMonthKey,
  todayKey,
} from '../utils/dates.js';
import { formatHours } from '../utils/formatters.js';

export default function CalendarPage() {
  const { user } = useAuth();
  const today = todayKey(user?.timezone);

  const [monthKey, setMonthKey] = useState(() => startOfMonthKey(today));
  const [selected, setSelected] = useState(today);

  const grid = useMemo(() => buildMonthGrid(monthKey), [monthKey]);
  const from = grid[0];
  const to = grid[grid.length - 1];

  const calendar = useFetch(() => calendarService.getCalendar({ from, to }), [from, to]);
  const day = useFetch(() => calendarService.getDay(selected), [selected]);

  // Ignore data that belongs to a previous month or day while a new one loads.
  const calendarData = calendar.data && calendar.data.from === from ? calendar.data : null;
  const dayData = day.data && day.data.dateKey === selected ? day.data : null;

  // Totals for the visible month only (the request also covers days from
  // neighbouring months to fill the grid).
  const monthTotals = useMemo(() => {
    if (!calendarData) return null;
    const days = calendarData.days.filter((item) => isSameMonth(item.dateKey, monthKey));
    return {
      hours: days.reduce((sum, item) => sum + (item.hours || 0), 0),
      activeDays: days.filter((item) => item.hours > 0).length,
      qualifyingDays: days.filter((item) => item.qualifying).length,
      goalsDue: days.reduce((sum, item) => sum + item.goalsDue.length, 0),
      goalsCompleted: days.reduce((sum, item) => sum + item.goalsCompleted.length, 0),
    };
  }, [calendarData, monthKey]);

  const goToMonth = (nextKey) => {
    setMonthKey(nextKey);
    // Keep the selected day inside the month being shown.
    setSelected(isSameMonth(nextKey, today) ? today : nextKey);
  };

  const isCurrentMonth = isSameMonth(monthKey, today);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Calendar"
        description="See what you studied and which goals were due on any day."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card
            title={formatMonthYear(monthKey)}
            icon={CalendarDays}
            action={
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  iconOnly
                  icon={ChevronLeft}
                  onClick={() => goToMonth(addMonthsToKey(monthKey, -1))}
                  aria-label="Previous month"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => goToMonth(startOfMonthKey(today))}
                  disabled={isCurrentMonth}
                >
                  Today
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  iconOnly
                  icon={ChevronRight}
                  onClick={() => goToMonth(addMonthsToKey(monthKey, 1))}
                  aria-label="Next month"
                />
              </div>
            }
          >
            {calendar.error && !calendarData ? (
              <ErrorState compact message={calendar.error} onRetry={() => calendar.reload()} />
            ) : (
              <>
                {monthTotals && (
                  <p className="mb-4 text-sm text-slate-400" aria-live="polite">
                    <span className="font-semibold text-white">{formatHours(monthTotals.hours)}</span> studied on{' '}
                    <span className="font-semibold text-white">{monthTotals.activeDays}</span>{' '}
                    {monthTotals.activeDays === 1 ? 'day' : 'days'} ·{' '}
                    <span className="font-semibold text-white">{monthTotals.qualifyingDays}</span> counted for your
                    streak · {monthTotals.goalsDue} {monthTotals.goalsDue === 1 ? 'goal' : 'goals'} due,{' '}
                    {monthTotals.goalsCompleted} completed
                  </p>
                )}
                <CalendarGrid
                  monthKey={monthKey}
                  days={calendarData?.days || []}
                  selectedKey={selected}
                  onSelect={setSelected}
                  loading={calendar.loading}
                />
              </>
            )}
          </Card>
        </div>

        <div className="lg:col-span-1">
          <DayDetailsPanel
            dateKey={selected}
            data={dayData}
            loading={day.loading}
            error={day.error}
            onRetry={() => day.reload()}
          />
        </div>
      </div>
    </div>
  );
}