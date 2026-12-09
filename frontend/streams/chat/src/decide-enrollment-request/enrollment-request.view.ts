import { PersonLabel } from '@u7-scl/fe-app';
import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { EnrollmentRequestScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Экран заявки в беседе: поток, подавший (профиля нет — строки нет) с ником
 * ссылкой или подсказкой и кнопкой группы сообщества, момент подачи в зоне
 * места беседы; решённая заявка — только строка итога. Кнопки «Принять»,
 * «Отклонить» и «Профиль» — варианты вида по манифесту.
 */
export const EnrollmentRequestView = ScreenPresenter.of(
  EnrollmentRequestScreenDef,
  {
    render: ({ data, context }, kit) => {
      if (data === undefined) {
        return kit.message(EnrollmentRequestScreenDef.label);
      }
      const text = new TextBuilder()
        .bold(`📨 Заявка в поток «${data.streamTitle}»`)
        .paragraph();
      if (!data.pending) {
        return kit.message(
          text.text(data.decisionLabel ?? '').build(),
          kit.options,
        );
      }
      const contact =
        data.applicant === undefined
          ? undefined
          : ContactLinks.of(data.applicant.person, data.applicant.communityUrl);
      if (data.applicant !== undefined && contact !== undefined) {
        text
          .bold('👤 Студент:')
          .text(` ${PersonLabel.of(data.applicant.person)}`)
          .line();
        if (contact.hasNick) {
          contact.appendNick(text);
          text.line();
        }
      }
      if (data.requestedAt !== undefined) {
        const zone = LocalZone.of(context.timeZone);
        text
          .bold('📅 Подана:')
          .text(
            ` ${zone.formatDate(data.requestedAt)}, ${zone.formatTime(data.requestedAt)}`,
          );
      }
      if (contact !== undefined && !contact.hasNick) {
        text.paragraph();
        contact.appendHint(text);
      }
      text
        .paragraph()
        .text(
          'Принять — студент сразу начнёт учиться. Отклонить — укажи причину, её увидит студент.',
        );
      return kit.message(
        text.build(),
        kit.options,
        contact === undefined ? [] : contact.links(kit),
      );
    },
  },
);
