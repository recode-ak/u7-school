import { RemoveCandidateScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * Экран кандидата на снятие в беседе: имя студента, поток и свежие дни без
 * активности; строка о том, что снятие уже произошло, — когда студент не
 * учится. Кнопки снятия и возврата — варианты по умолчанию из манифеста.
 */
export const RemoveCandidateView = ScreenPresenter.of(
  RemoveCandidateScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined) {
        return kit.message(RemoveCandidateScreenDef.label);
      }
      const text = new TextBuilder()
        .bold('🛑 Кандидат на снятие с учёбы')
        .paragraph()
        .text(
          `${InactivityTexts.student(data.studentName)} из группы «${data.streamTitle}» не занимался ${InactivityTexts.days(data.days)}.`,
        );
      text
        .paragraph()
        .text(
          data.inProgress
            ? 'Снятие исключит студента из группы студентов: он получит уведомление, прогресс сохранится.'
            : 'Студент уже не учится в потоке — снимать некого.',
        );
      return kit.message(text.build(), kit.options);
    },
  },
);
