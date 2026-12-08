import { ProgressBar } from '@u7-scl/fe-app';
import { StudyHubScreenDef, type StudyRecordStateName } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { SessionTexts } from '../shared/session-texts';

/** Строка состояния записи — по одной на каждое состояние хаба. */
const STATE_TEXTS: Readonly<Record<StudyRecordStateName, string>> = {
  studying: '▶️ Учишься',
  waiting: '⏳ Поток ещё не начался — занятия откроются со стартом.',
  programDone: '🏆 Программа модуля пройдена. Итог поставит ментор.',
  advanced: '✅ Модуль пройден.',
  notAdvanced: '🟡 Модуль пройден, но не освоен.',
  unfinished: '❌ Модуль не пройден.',
  left: '🚪 Ты ушёл из этого потока.',
  requested: '📨 Заявка отправлена — ментор ещё не решил.',
  declined: '🚫 Заявка отклонена.',
};

/** Название потока, когда его нет в ответе. */
const NO_TITLE = 'без названия';

/** Признак закрытого потока у записи с итогом. */
const STREAM_ENDED = '🏁 Поток завершён.';

/**
 * Хаб учёбы в беседе: три режима данных — одна запись (группа учёбы: поток,
 * «Учёба», закрытый поток, прогресс модуля; группа занятия: «Сейчас»,
 * «Последнее занятие»), список записей и «записей нет». Строки
 * списка идут кнопками: подпись и переход приносит код экрана, вид их не
 * печатает.
 */
export const StudyHubView = ScreenPresenter.of(StudyHubScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StudyHubScreenDef.label);
    // Однотипные — рядом: занятие, разделы учёбы, переходы из хаба.
    const options = ViewRows.of(kit.options)
      .join('session', [
        'startSession',
        'resumeSession',
        'endSession',
        'returnSession',
      ])
      .join('study', ['toProgram', 'toProgress'])
      .join('exits', ['toAll', 'toStreams', 'mainMenu']).options;
    const text = new TextBuilder().bold(StudyHubScreenDef.label);
    const record = data.record;
    if (record !== undefined) {
      text
        .paragraph()
        .bold('Поток:')
        .text(` ${record.title ?? NO_TITLE}`)
        .line()
        .bold('Учёба:')
        .text(` ${STATE_TEXTS[record.state]}`);
      if (record.streamEnded) text.line().text(STREAM_ENDED);
      if (record.module !== undefined) {
        text
          .line()
          .bold('📊 Прогресс:')
          .text(
            ` ${ProgressBar.of(record.module.completed, record.module.total).text}`,
          );
      }
      if (record.session !== undefined) {
        text.paragraph();
        const rows = SessionTexts.of(record.session, context.timeZone).rows();
        rows.forEach((row, index) => {
          if (index > 0) text.line();
          text.bold(row.label).text(` ${row.value}`);
        });
      }
      return kit.message(text.build(), options);
    }
    if (data.records !== undefined) {
      return kit.message(
        text.paragraph().text('Выбери поток, чтобы открыть:').build(),
        options,
      );
    }
    return kit.message(
      text
        .paragraph()
        .text('📖 Вы не записаны ни на один поток')
        .line()
        .text('Выбери поток в каталоге.')
        .build(),
      options,
    );
  },
});
