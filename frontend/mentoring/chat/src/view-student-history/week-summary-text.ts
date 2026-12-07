import type { StudentHistoryScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';
import { CalendarDayText } from './calendar-day-text';
import { StudyDuration } from './study-duration';

type Week = NonNullable<DataOf<typeof StudentHistoryScreenDef>['week']>;

/** Счётчики дня или недели. */
type Counts = {
  readonly issued: number;
  readonly completed: number;
  readonly credited: number;
  readonly studyMs: number;
};

/**
 * Сводка недели истории шагов: «Неделя: с – по», строка на день с событиями
 * («вт, 01.12 — выдано 5, пройдено 4 (зачтено 1), в занятиях 1 ч 05 мин.») и
 * «Итого:» теми же словами. Зачтено и время — только когда не ноль. Суммы
 * дней готовит код экрана, итог недели — их сложение для показа.
 */
export class WeekSummaryText {
  private constructor() {}

  /** Сводка новым абзацем в конце текста. */
  static appendTo(text: TextBuilder, week: Week): void {
    text
      .paragraph()
      .bold('Неделя:')
      .text(
        ` ${CalendarDayText.of(week.from).date()} – ${CalendarDayText.of(week.to).date()}`,
      );
    text.paragraph();
    week.days.forEach((day, i) => {
      if (i > 0) text.line();
      text.text(
        `${CalendarDayText.of(day.date).short()} — ${WeekSummaryText.counts(day)}`,
      );
    });
    text
      .paragraph()
      .bold('Итого:')
      .text(` ${WeekSummaryText.counts(WeekSummaryText.total(week))}`);
  }

  private static counts(counts: Counts): string {
    const credited = counts.credited > 0 ? ` (зачтено ${counts.credited})` : '';
    const time =
      counts.studyMs > 0
        ? `, в занятиях ${StudyDuration.of(counts.studyMs)}`
        : '';
    return `выдано ${counts.issued}, пройдено ${counts.completed}${credited}${time}`;
  }

  private static total(week: Week): Counts {
    return week.days.reduce(
      (sum, day) => ({
        issued: sum.issued + day.issued,
        completed: sum.completed + day.completed,
        credited: sum.credited + day.credited,
        studyMs: sum.studyMs + day.studyMs,
      }),
      { issued: 0, completed: 0, credited: 0, studyMs: 0 },
    );
  }
}
