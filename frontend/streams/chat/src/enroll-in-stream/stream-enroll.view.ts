import { LocalZone } from '@u7-scl/kernel';
import { STREAM_ENROLL_TEXTS, StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Запись на поток в беседе: название потока, своя живая запись этого потока
 * или состояние слова по остатку, признаку серии и блокировке из данных.
 * Кнопки способа записи, причины их отключения и «Назад» — варианты вида; поле
 * слова человек набирает сразу, поэтому вариант «Ввести слово» из подсказок
 * убран. Запрос слова и предел заранее — только когда его вообще можно ввести:
 * набор идёт, живой записи нет и в серии ещё не ошибался. Тексты —
 * `STREAM_ENROLL_TEXTS`, срок блокировки печатается в зоне места беседы.
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
    if (data.enrolledHere) {
      text.paragraph().text(STREAM_ENROLL_TEXTS.enrolledHere);
    } else if (data.requiresEnrollmentKey) {
      if (data.lockedUntil !== undefined) {
        const zone = LocalZone.of(context.timeZone);
        text
          .paragraph()
          .text(STREAM_ENROLL_TEXTS.lockedReason)
          .line()
          .text(
            STREAM_ENROLL_TEXTS.lockedNote.replace(
              '{time}',
              zone.formatTime(data.lockedUntil),
            ),
          );
      } else if (data.failedInSeries) {
        text
          .paragraph()
          .text(`${STREAM_ENROLL_TEXTS.wrongWord} ${data.attemptsLeft}`);
      } else if (data.isEnrolling && !data.hasLiveEnrollment) {
        text
          .paragraph()
          .text(STREAM_ENROLL_TEXTS.keyPrompt)
          .line()
          .text(STREAM_ENROLL_TEXTS.limitNote);
      }
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(text.build(), options);
  },
});
