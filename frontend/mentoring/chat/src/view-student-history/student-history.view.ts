import { LocalZone } from '@u7-scl/kernel';
import { StudentHistoryScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { HistoryStepText } from './history-step-text';

/**
 * «История шагов» в беседе: заголовок с именем студента и потоком,
 * «Страница» при нескольких, затем шаги свежими сверху — место, когда выдан и
 * пройден, время на шаг; зачтённый синхронизацией помечен, непройденный —
 * «ещё не пройден». Говорим фактами, без оценок. Листание — рядом, возврат —
 * по умолчанию.
 */
export const StudentHistoryView = ScreenPresenter.of(StudentHistoryScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StudentHistoryScreenDef.label);
    const steps = new HistoryStepText(LocalZone.of(context.timeZone));
    const text = new TextBuilder()
      .bold(
        `${StudentHistoryScreenDef.label} — ${data.studentName ?? 'студент'}`,
      )
      .line()
      .bold('Поток:')
      .text(` «${data.streamTitle}»`);
    if (data.pages > 1) {
      text
        .line()
        .bold('Страница:')
        .text(` ${data.page + 1} из ${data.pages}`);
    }
    if (data.steps.length === 0) {
      text.paragraph().text('Шагов пока не выдавали');
    }
    for (const step of data.steps) steps.appendTo(text, step);
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
