import { StudentOutcomeScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Заголовок экрана, когда итог уже поставлен: его можно сменить. */
const CHANGE_TITLE = '🎯 Сменить итог';

/** Слова о положении записи, когда итог поставить нельзя или он не нужен. */
const STATE_NOTES = {
  enrolled:
    'Студент ещё не начал учиться: итог поставить нельзя, снять с учёбы можно.',
  left: 'Студент ушёл с учёбы: итог и снятие не нужны.',
} as const;

/** Слова об итоге в строке «Сейчас:» — подписи действий экрана. */
const CURRENT_LABELS = {
  advanced: StudentOutcomeScreenDef.actions.advanced.label,
  not_advanced: StudentOutcomeScreenDef.actions.notAdvanced.label,
  unfinished: StudentOutcomeScreenDef.actions.unfinished.label,
} as const;

/**
 * «Итог» в беседе: заголовок «Итог» или «Сменить итог», поток и студент, при
 * смене — строка «Сейчас:» теми же словами, что кнопки. Без права управлять
 * потоком — слова о том, что итог ставит ментор. Кнопки и подтверждения —
 * варианты по умолчанию из Def.
 */
export const StudentOutcomeView = ScreenPresenter.of(StudentOutcomeScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StudentOutcomeScreenDef.label);
    const title =
      data.current === undefined ? StudentOutcomeScreenDef.label : CHANGE_TITLE;
    const text = new TextBuilder()
      .bold(title)
      .paragraph()
      .bold('Студент:')
      .text(` ${data.studentName ?? 'Студент'}`)
      .line()
      .bold('Поток:')
      .text(` «${data.streamTitle}»`);
    if (data.current !== undefined) {
      text.line().bold('Сейчас:').text(` ${CURRENT_LABELS[data.current]}`);
    }
    if (!data.canManage) {
      text.paragraph().text('Итог ставит ментор потока.');
    } else if (data.state === 'enrolled' || data.state === 'left') {
      text.paragraph().text(STATE_NOTES[data.state]);
    }
    return kit.message(text.build(), kit.options);
  },
});
