import type { ReadonlyAr } from 'dmg-core';
import type { Recipient, Who } from './abandonment-recipients.types';
import type { StreamAr } from './stream/stream.ar';
import type { AbandonCause } from './student/study-outcome.types';

/**
 * DQS «кого известить об уходе студента» — правило пропуска по инициатору и
 * причине ухода (D-40, DOM-15): домен решает, кому нужно сообщение, а поле
 * адресата выбирает `fields` уведомления. Ушёл сам — сообщают ментору потока;
 * снят ментором (за бездействие или по его решению) — сообщают студенту:
 * ментору своё решение известно и без сообщения, а студент иначе не узнает.
 * Остальное — никому. Идентификатор студента не выдаётся, когда адресат —
 * не он. Потока нет — некому.
 */
export class AbandonmentRecipientsDqs {
  constructor(private readonly stream: ReadonlyAr<StreamAr> | undefined) {}

  /** Адресаты уведомления об уходе студента `userId`; пусто — сообщать некому. */
  recipients({
    userId,
    who,
    cause,
  }: {
    userId: string;
    who: Who;
    cause: AbandonCause;
  }): Recipient[] {
    if (!this.stream) return [];
    if (who === 'self' && cause === 'voluntary') {
      return [{ mentorId: this.stream.mentorId() }];
    }
    if (who === 'mentor' && (cause === 'inactivity' || cause === 'by_mentor')) {
      return [{ userId }];
    }
    return [];
  }
}
