import { StreamStudentsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { StandingLegend } from './standing-legend';

type Summary = DataOf<typeof StreamStudentsScreenDef>['summary'];

/** Строки итогов в порядке показа: подпись и поле сводки. */
const OUTCOME_LINES: readonly {
  readonly label: string;
  readonly field: Exclude<keyof Summary, 'total' | 'studying' | 'left'>;
}[] = [
  { label: '⏳ ждут итога:', field: 'awaitingOutcome' },
  { label: '✅ модуль пройден:', field: 'passed' },
  { label: '🟡 пройден, но не освоен:', field: 'notMastered' },
  { label: '❌ не пройден:', field: 'unfinished' },
];

/**
 * Список студентов потока в беседе: заголовок с названием, сводка по всему
 * потоку, итоги — только ненулевые, «Страница k из n» при нескольких
 * страницах, легенда значков показанной страницы. Строки — действие `open`,
 * подпись и числа готовит код экрана; здесь только текст и ряд листания.
 */
export const StreamStudentsView = ScreenPresenter.of(StreamStudentsScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamStudentsScreenDef.label);
    const { summary } = data;
    const text = new TextBuilder()
      .bold(`${StreamStudentsScreenDef.label} — «${data.streamTitle}»`)
      .paragraph()
      .text(
        `Студентов ${summary.total}, учатся ${summary.studying}, выбыли ${summary.left}`,
      );

    const outcomes = OUTCOME_LINES.filter((item) => summary[item.field] > 0);
    outcomes.forEach((item, i) => {
      if (i === 0) text.line();
      else text.text(' · ');
      text.bold(item.label).text(` ${summary[item.field]}`);
    });
    if (data.pages > 1) {
      text.line().text(`Страница ${data.page + 1} из ${data.pages}`);
    }

    if (data.students.length === 0) {
      text
        .paragraph()
        .text(
          summary.total === 0 ? 'Студентов пока нет' : 'Все студенты выбыли',
        );
    } else {
      text.paragraph().text(StandingLegend.text(data.legend));
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
