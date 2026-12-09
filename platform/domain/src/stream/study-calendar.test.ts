import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolDay } from './school-day';
import { StudyCalendar } from './study-calendar';

// Расчёты «занятий по календарю школы»: дни, недели и серия недель по
// списку моментов; недели объединения отрезков. Номера дня и недели даёт
// `SchoolDay` (его границы — school-day.test.ts), здесь — подсчёт по ним.
// Зона — Asia/Oral (UTC+5), июнь 2026: 1-е, 8-е, 15-е, 22-е, 29-е — понедельники.

const calendar = new StudyCalendar(new SchoolDay(LocalZone.of('Asia/Oral')));

/** Момент июня 2026 по местному времени школы (UTC+5). */
const local = (day: number, hour = 12, minute = 0) =>
  Date.UTC(2026, 5, day, hour - 5, minute);

/** Понедельники июня 2026 по порядку: неделя 0, 1, 2, … */
const MONDAYS = [1, 8, 15, 22, 29] as const;
const inWeek = (week: number, hour = 12) =>
  local(MONDAYS[week] as number, hour);

describe('StudyCalendar.activity — дни, недели, серия', () => {
  it('моментов нет — нули', () => {
    expect(calendar.activity([])).toEqual({
      days: 0,
      weeks: 0,
      longestStreak: 0,
    });
  });

  it('несколько моментов одного дня — один день, одна неделя', () => {
    expect(
      calendar.activity([local(3, 9), local(3, 14), local(3, 22, 59)]),
    ).toEqual({ days: 1, weeks: 1, longestStreak: 1 });
  });

  it('порядок и повторы моментов не важны', () => {
    expect(
      calendar.activity([local(3), local(1), local(3), local(1), local(2)]),
    ).toEqual({ days: 3, weeks: 1, longestStreak: 1 });
  });

  it('две цепочки соседних недель — серия берёт длиннейшую', () => {
    // цепочки: недели 0-1-2 (три) и 4 (одна)
    const moments = [inWeek(0), inWeek(1), inWeek(2), inWeek(4)];

    expect(calendar.activity(moments)).toEqual({
      days: 4,
      weeks: 4,
      longestStreak: 3,
    });
  });

  it('разрыв в одну неделю рвёт серию', () => {
    expect(calendar.activity([inWeek(0), inWeek(2)])).toEqual({
      days: 2,
      weeks: 2,
      longestStreak: 1,
    });
  });

  it('последняя цепочка длиннее первой — серия по ней', () => {
    const moments = [inWeek(0), inWeek(2), inWeek(3), inWeek(4)];

    expect(calendar.activity(moments).longestStreak).toBe(3);
  });
});

describe('StudyCalendar.periodWeeks — недели объединения отрезков', () => {
  it('отрезков нет — 0 недель', () => {
    expect(calendar.periodWeeks([])).toBe(0);
  });

  it('отрезок внутри одной недели — 1', () => {
    expect(calendar.periodWeeks([{ from: local(2), to: local(5) }])).toBe(1);
  });

  it('отрезок покрывает все недели от первой до последней включительно', () => {
    expect(calendar.periodWeeks([{ from: inWeek(0), to: inWeek(3) }])).toBe(4);
  });

  it('перекрытие отрезков не удваивает недели', () => {
    expect(
      calendar.periodWeeks([
        { from: inWeek(0), to: inWeek(2) },
        { from: inWeek(1), to: inWeek(3) },
      ]),
    ).toBe(4);
  });

  it('разрыв между отрезками в период не входит', () => {
    expect(
      calendar.periodWeeks([
        { from: inWeek(0), to: inWeek(1) },
        { from: inWeek(4), to: inWeek(4) },
      ]),
    ).toBe(3);
  });
});
