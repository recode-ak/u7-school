import type { StudentCard } from '@u7-scl/domain/stream/contract';
import type { StudyRecordStateName } from '@u7-scl/ui';

/** Положение учёбы живой записи: что сказать человеку строкой статуса. */
export type StudyStatusLine = {
  readonly kind:
    | 'onTrack'
    | 'pause'
    | 'slowPace'
    | 'longPause'
    | 'awaitsOutcome';
  readonly days?: number;
};

/** Статус записи и её последнее занятие; у записи не в учёбе обоих нет. */
export type StudyStatusData = {
  readonly status?: StudyStatusLine;
  readonly lastActivity?: { readonly hours: number };
};

const DAY_HOURS = 24;

/**
 * Строка статуса и последнее занятие по состоянию записи и карточке прогресса.
 * «Ждёт итога» важнее отставания; у итога, выбывшего и не начавшего учёбу
 * статуса нет. Причину отставания (пауза или темп ниже группы) даёт домен
 * (`lagReason`), порогов здесь нет. Последнее занятие — только при учёбе и
 * только если активность была.
 */
export class StudyStatus {
  private constructor() {}

  static of(
    state: StudyRecordStateName,
    card: Pick<
      StudentCard,
      'lagLevel' | 'lagReason' | 'hasActivity' | 'hoursSinceLastActivity'
    >,
  ): StudyStatusData {
    if (state !== 'studying' && state !== 'programDone') return {};
    const hours = card.hoursSinceLastActivity;
    return {
      status:
        state === 'programDone'
          ? { kind: 'awaitsOutcome' }
          : StudyStatus.pace(card),
      ...(card.hasActivity ? { lastActivity: { hours } } : {}),
    };
  }

  private static pace(
    card: Pick<
      StudentCard,
      'lagLevel' | 'lagReason' | 'hoursSinceLastActivity'
    >,
  ): StudyStatusLine {
    const days = Math.round(card.hoursSinceLastActivity / DAY_HOURS);
    if (card.lagLevel === 'critical') return { kind: 'longPause', days };
    if (card.lagLevel === 'on_track') return { kind: 'onTrack' };
    return card.lagReason === 'pause'
      ? { kind: 'pause', days }
      : { kind: 'slowPace' };
  }
}
