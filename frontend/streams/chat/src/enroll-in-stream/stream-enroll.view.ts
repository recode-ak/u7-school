import { LocalZone } from '@u7-scl/kernel';
import { STREAM_ENROLL_TEXTS, StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Запись на поток в беседе: название потока, своя запись в нём или состояние
 * слова по остатку, признаку серии и блокировке из данных. В идущем потоке —
 * пояснение, что запись по заявке; заявка подана и прошлая отклонённая
 * заявка с причиной — свои строки. Кнопки способа записи, причины их
 * отключения и «Назад» — варианты вида; поле слова человек набирает сразу,
 * поэтому вариант «Ввести слово» из подсказок убран. Запрос слова и предел
 * заранее — только когда его вообще можно ввести: вход открыт, живой записи
 * нет, записи этого потока нет или она отклонена и в серии ещё не ошибался.
 * Внизу — к кому идти с вопросами по записи (ментор из данных, если он есть).
 * Тексты — `STREAM_ENROLL_TEXTS`, срок блокировки печатается в зоне места
 * беседы.
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
    const canApply =
      data.ownCategory === undefined || data.ownCategory === 'declined';
    if (data.enrolledHere) {
      text.paragraph().text(STREAM_ENROLL_TEXTS.enrolledHere);
    } else if (data.ownCategory === 'requested') {
      text.paragraph().text(STREAM_ENROLL_TEXTS.requestPending);
    } else {
      if (data.ownCategory === 'declined') {
        const reason =
          data.declineReason === undefined ? '' : ` ${data.declineReason}`;
        text.paragraph().text(`${STREAM_ENROLL_TEXTS.declinedPrefix}${reason}`);
      }
      if (data.entryByRequest && canApply) {
        text.paragraph().text(STREAM_ENROLL_TEXTS.byRequest);
      }
      if (data.requiresEnrollmentKey) {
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
        } else if (data.acceptsEntry && !data.hasLiveEnrollment && canApply) {
          text
            .paragraph()
            .text(STREAM_ENROLL_TEXTS.keyPrompt)
            .line()
            .text(STREAM_ENROLL_TEXTS.limitNote);
        }
      }
    }
    if (data.mentor !== undefined) {
      const nick =
        data.mentor.nick === undefined ? '' : ` (t.me/${data.mentor.nick})`;
      text
        .paragraph()
        .text(`${STREAM_ENROLL_TEXTS.mentorAsk} ${data.mentor.name}${nick}`);
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(text.build(), options);
  },
});
