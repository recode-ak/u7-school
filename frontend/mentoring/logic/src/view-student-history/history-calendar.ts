import type { StepHistoryEntry } from '@u7-scl/domain/stream/contract';
import type { LocalZone } from '@u7-scl/kernel';

const DAY_MS = 86_400_000;

/** Часть дня выдачи: шаги свежими сверху. */
export type DayPage = {
  readonly date: string;
  readonly part: number;
  readonly parts: number;
  readonly entries: readonly StepHistoryEntry[];
};

/** Итог одного дня недели. */
export type WeekDay = {
  readonly date: string;
  readonly issued: number;
  readonly completed: number;
  readonly credited: number;
  readonly studyMs: number;
};

/** Неделя сводкой: с понедельника по воскресенье, дни с событиями. */
export type WeekPage = {
  readonly from: string;
  readonly to: string;
  readonly days: WeekDay[];
};

/**
 * Раскладка истории шагов по календарю места беседы: дни выдачи частями и
 * недели сводкой. Дни — `YYYY-MM-DD` зоны места, неделя — с понедельника. В
 * сводке выдача считается по дню выдачи, прохождение, зачёт и время — по дню
 * прохождения. Числа домена не пересчитываются, только складываются по дням.
 *
 * @see ./student-history.scode.test.ts
 */
export class HistoryCalendar {
  constructor(private readonly zone: LocalZone) {}

  /**
   * Страницы «по дням»: шаги свежими сверху, сгруппированные по дню выдачи;
   * день больше `size` шагов делится на части. Свежий день — первая страница.
   */
  dayPages(newestFirst: readonly StepHistoryEntry[], size: number): DayPage[] {
    const days = new Map<string, StepHistoryEntry[]>();
    for (const entry of newestFirst) {
      const date = this.zone.dayOf(entry.issuedAt);
      const day = days.get(date) ?? [];
      day.push(entry);
      days.set(date, day);
    }
    return [...days].flatMap(([date, entries]) => {
      const parts = Math.ceil(entries.length / size);
      return Array.from({ length: parts }, (_, part) => ({
        date,
        part,
        parts,
        entries: entries.slice(part * size, (part + 1) * size),
      }));
    });
  }

  /** Страницы «по неделям»: недели с событиями, свежая первой; дни — от понедельника. */
  weekPages(entries: readonly StepHistoryEntry[]): WeekPage[] {
    const days = new Map<string, WeekDay>();
    const add = (at: number, change: Partial<WeekDay>) => {
      const date = this.zone.dayOf(at);
      const day = days.get(date) ?? HistoryCalendar.emptyDay(date);
      days.set(date, {
        date,
        issued: day.issued + (change.issued ?? 0),
        completed: day.completed + (change.completed ?? 0),
        credited: day.credited + (change.credited ?? 0),
        studyMs: day.studyMs + (change.studyMs ?? 0),
      });
    };
    for (const entry of entries) {
      add(entry.issuedAt, { issued: 1 });
      if (entry.completedAt !== undefined) {
        add(entry.completedAt, {
          completed: 1,
          credited: entry.credited ? 1 : 0,
          studyMs: entry.studyMs ?? 0,
        });
      }
    }
    const weeks = new Map<string, WeekDay[]>();
    for (const day of [...days.values()].sort((a, b) =>
      a.date.localeCompare(b.date),
    )) {
      const monday = HistoryCalendar.mondayOf(day.date);
      weeks.set(monday, [...(weeks.get(monday) ?? []), day]);
    }
    return [...weeks]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([from, weekDays]) => ({
        from,
        to: HistoryCalendar.shift(from, 6),
        days: weekDays,
      }));
  }

  private static emptyDay(date: string): WeekDay {
    return { date, issued: 0, completed: 0, credited: 0, studyMs: 0 };
  }

  /** Понедельник недели календарного дня. */
  private static mondayOf(date: string): string {
    const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
    return HistoryCalendar.shift(date, -weekday);
  }

  /** Календарный день через `days` дней. */
  private static shift(date: string, days: number): string {
    const at = Date.parse(`${date}T00:00:00Z`) + days * DAY_MS;
    return new Date(at).toISOString().slice(0, 10);
  }
}
