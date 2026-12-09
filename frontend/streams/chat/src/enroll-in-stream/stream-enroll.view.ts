import { PersonLabel } from '@u7-scl/fe-app';
import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { STREAM_ENROLL_TEXTS, StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Запись на поток в беседе: название, своя запись или состояние слова,
 * причина «записаться нельзя», пояснение про заявку в идущем потоке,
 * причина прошлого отказа и строка про ментора: ник ссылкой, без ника —
 * подсказка и кнопка группы сообщества. Что можно подать (`canApply`) решает код экрана, вид только читает.
 *
 * @see ./stream-enroll.view.test.ts
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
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
      if (data.blockReason !== undefined) {
        text.paragraph().text(data.blockReason);
      }
      if (data.entryByRequest && data.canApply) {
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
        } else if (data.acceptsEntry && data.canApply) {
          text
            .paragraph()
            .text(STREAM_ENROLL_TEXTS.keyPrompt)
            .line()
            .text(STREAM_ENROLL_TEXTS.limitNote);
        }
      }
    }
    const contact =
      data.mentor === undefined
        ? undefined
        : ContactLinks.of(data.mentor.person, data.mentor.communityUrl);
    if (data.mentor !== undefined && contact !== undefined) {
      text
        .paragraph()
        .text(
          `${STREAM_ENROLL_TEXTS.mentorAsk} ${PersonLabel.of(data.mentor.person)}`,
        );
      if (contact.hasNick) {
        text.line();
        contact.appendNick(text);
      } else {
        text.paragraph();
        contact.appendHint(text);
      }
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(
      text.build(),
      options,
      contact === undefined ? [] : contact.links(kit),
    );
  },
});
