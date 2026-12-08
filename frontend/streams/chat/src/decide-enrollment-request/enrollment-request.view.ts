import { LocalZone } from '@u7-scl/kernel';
import { EnrollmentRequestScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Имя в тексте, когда профиля подавшего нет (ERR-07). */
const NO_NAME = 'Студент';

/**
 * Экран заявки в беседе: поток, имя подавшего и момент подачи в зоне места
 * беседы; решённая заявка — только строка итога. Кнопки «Принять» и
 * «Отклонить» — варианты вида по манифесту.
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
      text.bold('👤 Студент:').text(` ${data.studentName ?? NO_NAME}`);
      if (data.requestedAt !== undefined) {
        const zone = LocalZone.of(context.timeZone);
        text
          .line()
          .bold('📅 Подана:')
          .text(
            ` ${zone.formatDate(data.requestedAt)}, ${zone.formatTime(data.requestedAt)}`,
          );
      }
      text
        .paragraph()
        .text(
          'Принять — студент сразу начнёт учиться. Отклонить — укажи причину, её увидит студент.',
        );
      return kit.message(text.build(), kit.options);
    },
  },
);
