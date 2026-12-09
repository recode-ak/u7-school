import type { Timestamp } from 'dmg-core';
import type { SchoolDay } from './school-day';
import type { StudyActivity, StudySpan } from './study-calendar.types';

/**
 * Занятия по календарю школы: дни, недели и серии недель по моментам учёбы,
 * недели периода по отрезкам. Номер дня и недели (зона, неделя с понедельника)
 * — у `SchoolDay`; здесь только счёт. Часов не читает (DOM-14).
 */
export class StudyCalendar {
  constructor(private readonly day: SchoolDay) {}

  /**
   * Различные дни школы, различные недели и длиннейшая цепочка соседних
   * недель среди моментов; порядок и повторы моментов не важны.
   */
  activity(moments: readonly Timestamp[]): StudyActivity {
    const days = new Set(moments.map((at) => this.day.dayNumber(at)));
    const weeks = [...new Set(moments.map((at) => this.day.weekNumber(at)))];
    return {
      days: days.size,
      weeks: weeks.length,
      longestStreak: this.longestStreak(weeks),
    };
  }

  /**
   * Недель в объединении отрезков: неделя входит, если её касается хоть один
   * отрезок. Перекрытия не удваивают недели, разрывы между отрезками в период
   * не входят.
   */
  periodWeeks(spans: readonly StudySpan[]): number {
    const weeks = new Set<number>();
    for (const { from, to } of spans) {
      const last = this.day.weekNumber(to);
      for (let week = this.day.weekNumber(from); week <= last; week++) {
        weeks.add(week);
      }
    }
    return weeks.size;
  }

  /** Длиннейшая цепочка подряд идущих номеров недель; номера без повторов. */
  private longestStreak(weeks: readonly number[]): number {
    const sorted = [...weeks].sort((a, b) => a - b);
    let longest = 0;
    let current = 0;
    let previous: number | undefined;
    for (const week of sorted) {
      current =
        previous !== undefined && week === previous + 1 ? current + 1 : 1;
      longest = Math.max(longest, current);
      previous = week;
    }
    return longest;
  }
}
