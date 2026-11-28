import type { ReadonlyAr } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';

/** Инициатор ухода — поле payload `StudentEvents.abandoned`. */
type Who = 'self' | 'mentor';
/** Причина ухода — поле payload `StudentEvents.abandoned`. */
type Cause = 'voluntary' | 'inactivity' | 'by_mentor';

/** Адресат уведомления об уходе: ментор потока или сам ушедший студент. */
type Recipient = { readonly mentorId?: string; readonly userId?: string };

/**
 * DQS «кого известить об уходе студента» — правило пропуска по инициатору и
 * причине ухода (D-40, DOM-15): домен решает, кому нужно сообщение, а экран
 * и вид выбирают поле адресата. Ушёл сам — сообщают ментору потока; снят за
 * бездействие — сообщают студенту; снят по решению ментора и остальное —
 * никому (решение ментора известно ему и без сообщения). Идентификатор
 * студента не выдаётся, когда адресат — не он. Потока нет — некому.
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
    cause: Cause;
  }): Recipient[] {
    if (!this.stream) return [];
    if (who === 'self' && cause === 'voluntary') {
      return [{ mentorId: this.stream.mentorId() }];
    }
    if (who === 'mentor' && cause === 'inactivity') return [{ userId }];
    return [];
  }
}
