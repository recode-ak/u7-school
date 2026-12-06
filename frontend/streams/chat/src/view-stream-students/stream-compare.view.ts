import { StreamCompareScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { StandingLegend } from './standing-legend';

type Data = DataOf<typeof StreamCompareScreenDef>;

/** Слова порядка таблицы. */
const SORT_WORDS: Readonly<Record<Data['sort'], string>> = {
  standing: 'по состоянию',
  progress: 'по прогрессу',
  activity: 'по последнему занятию',
};

/** Заметка к строке словами канала. Свободная функция — локальная форма текста вида, состояния нет. */
const noteText = (note: NonNullable<Data['students'][number]['note']>) =>
  note.kind === 'pause' ? `пауза ${note.days} дн.` : 'ждёт итога';

/**
 * Сравнение студентов потока в беседе: заголовок с названием, порядок
 * таблицы, строки по студенту («значок имя — N%» и заметка о паузе или
 * ожидании итога), «Страница k из n» при нескольких страницах, легенда
 * значков страницы. Подписи, заметки и числа готовит код экрана; здесь
 * только текст и ряды кнопок: сортировки и листание.
 */
export const StreamCompareView = ScreenPresenter.of(StreamCompareScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamCompareScreenDef.label);
    const text = new TextBuilder()
      .bold(`${StreamCompareScreenDef.label} — «${data.streamTitle}»`)
      .line()
      .bold('Порядок:')
      .text(` ${SORT_WORDS[data.sort]}`);
    if (data.pages > 1) {
      text.line().text(`Страница ${data.page + 1} из ${data.pages}`);
    }

    if (data.students.length === 0) {
      text
        .paragraph()
        .text(
          data.summary.total === 0
            ? 'Студентов пока нет'
            : 'Все студенты выбыли',
        );
    } else {
      text.paragraph();
      data.students.forEach((row, i) => {
        if (i > 0) text.line();
        text.text(
          row.note === undefined
            ? row.label
            : `${row.label} · ${noteText(row.note)}`,
        );
      });
      text.paragraph().text(StandingLegend.text(data.legend));
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options)
        .join('sorts', ['sortStanding', 'sortProgress', 'sortActivity'])
        .join('pages', ['prev', 'next']).options,
    );
  },
});
