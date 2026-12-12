import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  ContributionCalendarData,
  ContributionDay,
  ContributionLevel,
  LanguageStat,
} from '@/types/site';
import type { CalendarViewMode } from '@/shell/executor';

interface ContributionCalendarProps {
  calendar: ContributionCalendarData;
  languages: LanguageStat[];
  initialView?: CalendarViewMode;
  activeLanguage?: string | null;
  onSelectLanguage?: (language: string | null) => void;
}

interface TooltipState {
  day: ContributionDay;
  x: number;
  y: number;
  placement: 'top' | 'bottom';
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
const LEVELS: ContributionLevel[] = [0, 1, 2, 3, 4];

function formatDateReadable(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${iso} (${weekdays[dt.getUTCDay()]})`;
}

export const ContributionCalendar: React.FC<ContributionCalendarProps> = ({
  calendar,
  languages,
  initialView = 'grid',
  activeLanguage = null,
  onSelectLanguage,
}) => {
  const [viewMode, setViewMode] = useState<CalendarViewMode>(initialView);
  const [highlightLevel, setHighlightLevel] = useState<ContributionLevel | null>(null);
  const [pinnedDay, setPinnedDay] = useState<ContributionDay | null>(null);
  const [focusedDate, setFocusedDate] = useState<string>(() => calendar.rangeEnd);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Dismiss fixed tooltip on page/container scroll to avoid orphaned popovers
  useEffect(() => {
    if (!tooltip) return;
    const dismiss = () => setTooltip(null);
    window.addEventListener('scroll', dismiss, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', dismiss, { capture: true });
  }, [tooltip]);

  // Build flat coordinate map for roving arrow-key navigation across 7x53 matrix
  const matrix = useMemo(() => {
    const grid: (ContributionDay | null)[][] = calendar.weeks.map((week) => {
      const col: (ContributionDay | null)[] = Array(7).fill(null);
      for (const day of week.days) {
        col[day.weekday] = day;
      }
      return col;
    });
    return grid;
  }, [calendar.weeks]);

  // Compute month header markers aligned with the first week where a month starts
  const monthLabels = useMemo(() => {
    const labels: string[] = [];
    let prevMonth = -1;
    calendar.weeks.forEach((week, colIdx) => {
      const firstDay = week.days[0];
      if (!firstDay) {
        labels.push('');
        return;
      }
      const monthIdx = Number(firstDay.date.slice(5, 7)) - 1;
      if (monthIdx !== prevMonth && (colIdx === 0 || colIdx > 1)) {
        labels.push(MONTH_SHORT[monthIdx] || '');
        prevMonth = monthIdx;
      } else {
        labels.push('');
      }
    });
    return labels;
  }, [calendar.weeks]);

  const maxMonthlyCount = useMemo(
    () => Math.max(1, ...calendar.monthly.map((m) => m.count)),
    [calendar.monthly]
  );

  // Scroll to most recent weeks on narrow screens so users immediately see today
  useEffect(() => {
    if (viewMode !== 'grid') return;
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [viewMode]);

  const showTooltipForElement = (day: ContributionDay, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const halfWidth = 115;
    const clampedX = Math.max(
      halfWidth,
      Math.min(window.innerWidth - halfWidth, rect.left + rect.width / 2)
    );
    const showBelow = rect.top < 54;
    setTooltip({
      day,
      x: clampedX,
      y: showBelow ? rect.bottom : rect.top,
      placement: showBelow ? 'bottom' : 'top',
    });
  };

  const focusCell = (col: number, row: number) => {
    const clampedCol = Math.max(0, Math.min(matrix.length - 1, col));
    const clampedRow = Math.max(0, Math.min(6, row));
    const target = matrix[clampedCol]?.[clampedRow];
    if (!target) return;
    setFocusedDate(target.date);
    const btn = cellRefs.current.get(target.date);
    if (btn) {
      btn.focus();
      setPinnedDay(target);
      showTooltipForElement(target, btn);
    }
  };

  const handleCellKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    colIdx: number,
    rowIdx: number,
    day: ContributionDay
  ) => {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        focusCell(colIdx + 1, rowIdx);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        focusCell(colIdx - 1, rowIdx);
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (rowIdx < 6 && matrix[colIdx]?.[rowIdx + 1]) {
          focusCell(colIdx, rowIdx + 1);
        } else if (colIdx + 1 < matrix.length) {
          focusCell(colIdx + 1, 0);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (rowIdx > 0 && matrix[colIdx]?.[rowIdx - 1]) {
          focusCell(colIdx, rowIdx - 1);
        } else if (colIdx > 0) {
          focusCell(colIdx - 1, 6);
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        setPinnedDay((prev) => (prev?.date === day.date ? null : day));
        break;
      case 'Escape':
        setPinnedDay(null);
        setTooltip(null);
        break;
    }
  };

  const inspectedDay = tooltip?.day || pinnedDay;

  return (
    <section className="calendar-panel" aria-label="GitHub contribution calendar">
      <div className="calendar-header">
        <div className="calendar-headline">
          <span className="calendar-total">{calendar.total.toLocaleString()}</span>
          <span>contributions in the last year</span>
          <span className="calendar-range">
            ({calendar.rangeStart} → {calendar.rangeEnd})
          </span>
        </div>

        <div className="seg-control" role="group" aria-label="Calendar view mode">
          <button
            type="button"
            className="seg-btn"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
          >
            heatmap
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={viewMode === 'monthly'}
            onClick={() => setViewMode('monthly')}
          >
            monthly
          </button>
        </div>
      </div>

      <div className="calendar-canvas-wrap">
        {viewMode === 'grid' ? (
          <>
            <div className="calendar-scroll" ref={scrollRef}>
              <div className="heatmap-frame" role="grid" aria-label="52-week contribution heatmap">
                <div className="heatmap-months" aria-hidden="true">
                  {monthLabels.map((label, idx) => (
                    <span key={idx} className="heatmap-month-label">
                      {label}
                    </span>
                  ))}
                </div>

                <div className="heatmap-body">
                  <div className="heatmap-weekdays" aria-hidden="true">
                    {WEEKDAY_LABELS.map((label, idx) => (
                      <span key={idx}>{label}</span>
                    ))}
                  </div>

                  <div className="heatmap-weeks">
                    {matrix.map((col, colIdx) => (
                      <div key={colIdx} className="heatmap-week" role="row">
                        {col.map((day, rowIdx) => {
                          if (!day) {
                            return (
                              <span
                                key={`empty-${colIdx}-${rowIdx}`}
                                className="heatmap-cell heatmap-cell--empty"
                                aria-hidden="true"
                              />
                            );
                          }
                          const isPinned = pinnedDay?.date === day.date;
                          const isDimmed =
                            highlightLevel !== null && day.level !== highlightLevel;
                          return (
                            <button
                              key={day.date}
                              ref={(node) => {
                                if (node) cellRefs.current.set(day.date, node);
                                else cellRefs.current.delete(day.date);
                              }}
                              type="button"
                              role="gridcell"
                              tabIndex={day.date === focusedDate ? 0 : -1}
                              className="heatmap-cell"
                              data-level={day.level}
                              data-active={isPinned ? 'true' : undefined}
                              data-dimmed={isDimmed ? 'true' : undefined}
                              aria-label={`${day.date}: ${day.count} contributions`}
                              onMouseEnter={(e) => showTooltipForElement(day, e.currentTarget)}
                              onMouseLeave={() => setTooltip(null)}
                              onFocus={(e) => {
                                setFocusedDate(day.date);
                                showTooltipForElement(day, e.currentTarget);
                              }}
                              onBlur={() => setTooltip(null)}
                              onClick={() => {
                                setFocusedDate(day.date);
                                setPinnedDay((prev) => (prev?.date === day.date ? null : day));
                              }}
                              onKeyDown={(e) => handleCellKeyDown(e, colIdx, rowIdx, day)}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="calendar-meta-bar">
              <div className="calendar-inspect-text">
                {inspectedDay ? (
                  <>
                    <span>{formatDateReadable(inspectedDay.date)}:</span>
                    <strong>
                      {inspectedDay.count}{' '}
                      {inspectedDay.count === 1 ? 'contribution' : 'contributions'}
                    </strong>
                    {pinnedDay && (
                      <button
                        type="button"
                        onClick={() => setPinnedDay(null)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--ink-muted)',
                          cursor: 'pointer',
                          padding: '0 4px',
                        }}
                      >
                        [clear]
                      </button>
                    )}
                  </>
                ) : (
                  <span>hover or use ↑↓←→ keys to inspect any day</span>
                )}
              </div>

              <div className="legend-strip" aria-label="Filter by contribution intensity">
                <span>Less</span>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className="legend-btn"
                    data-level={lvl}
                    aria-pressed={highlightLevel === lvl}
                    title={`Highlight level ${lvl}`}
                    onMouseEnter={() => setHighlightLevel(lvl)}
                    onMouseLeave={() => setHighlightLevel(null)}
                    onClick={() =>
                      setHighlightLevel((prev) => (prev === lvl ? null : lvl))
                    }
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </>
        ) : (
          <div className="monthly-chart" role="img" aria-label="Monthly contributions bar chart">
            {calendar.monthly.map((item) => {
              const pct = Math.max(4, Math.round((item.count / maxMonthlyCount) * 100));
              return (
                <div
                  key={item.month}
                  className="monthly-col"
                  title={`${item.month}: ${item.count} contributions`}
                >
                  <span className="monthly-count">{item.count}</span>
                  <div className="monthly-bar-track">
                    <div className="monthly-bar-fill" style={{ height: `${pct}%` }} />
                  </div>
                  <span className="monthly-label">{item.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* KPI Metrics Strip */}
      <div className="kpi-strip">
        <div className="kpi-cell">
          <span className="kpi-label">Current Streak</span>
          <span className="kpi-value">{calendar.currentStreak} days</span>
          <span className="kpi-sub">active run</span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Longest Streak</span>
          <span className="kpi-value">{calendar.longestStreak} days</span>
          <span className="kpi-sub">personal best</span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Active Days</span>
          <span className="kpi-value">{calendar.activeDays} / 365</span>
          <span className="kpi-sub">{Math.round((calendar.activeDays / 365) * 100)}% of year</span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Active Avg</span>
          <span className="kpi-value">{calendar.averagePerActiveDay}</span>
          <span className="kpi-sub">commits / active day</span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Peak Day</span>
          <span className="kpi-value">{calendar.maxDay.count}</span>
          <span className="kpi-sub">{calendar.maxDay.date}</span>
        </div>
      </div>

      {/* Interactive Language Breakdown Bar */}
      {languages.length > 0 && (
        <div className="lang-section">
          <div className="lang-track" aria-label="Repository language distribution">
            {languages.map((lang) => (
              <button
                key={lang.name}
                type="button"
                className="lang-segment"
                style={{
                  width: `${lang.percentage}%`,
                  backgroundColor: lang.color,
                  opacity:
                    activeLanguage && activeLanguage !== lang.name ? 0.25 : 1,
                }}
                title={`${lang.name}: ${lang.percentage}% (${lang.count} repos)`}
                onClick={() =>
                  onSelectLanguage?.(activeLanguage === lang.name ? null : lang.name)
                }
              />
            ))}
          </div>

          <div className="lang-legend">
            {languages.map((lang) => {
              const selected = activeLanguage === lang.name;
              return (
                <button
                  key={lang.name}
                  type="button"
                  className="lang-chip"
                  aria-pressed={selected}
                  onClick={() => onSelectLanguage?.(selected ? null : lang.name)}
                >
                  <span
                    className="lang-dot"
                    style={{ backgroundColor: lang.color }}
                    aria-hidden="true"
                  />
                  <span>{lang.name}</span>
                  <span className="lang-pct">{lang.percentage}%</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="calendar-tooltip"
            data-placement={tooltip.placement}
            style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
            role="tooltip"
          >
            <strong>
              {tooltip.day.count} {tooltip.day.count === 1 ? 'commit' : 'commits'}
            </strong>{' '}
            on {formatDateReadable(tooltip.day.date)}
          </div>,
          document.body
        )}
    </section>
  );
};
