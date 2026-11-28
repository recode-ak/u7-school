import { CandidateNoticeNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * «🛑 Кандидат на снятие» ментору: имя студента, поток и дни без активности;
 * строка о прежних предупреждениях — только когда они были. Имени нет —
 * «Студент». Ссылка ведёт на экран кандидата, где ментор решает вопрос.
 */
export const CandidateNoticeView = NotificationPresenter.for(
  CandidateNoticeNotificationDef,
  ({ studentName, streamTitle, days, wasWarned }) => {
    const lines = [
      '🛑 Кандидат на снятие с учёбы',
      '',
      `${InactivityTexts.student(studentName)} из группы «${streamTitle}» не занимался ${InactivityTexts.days(days)}.`,
    ];
    if (wasWarned) {
      lines.push('', 'ℹ️ Уведомления были ранее отправлены студенту.');
    }
    return lines.join('\n');
  },
);
