import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import { GroupReviewEvents } from './group-review.events';
import { GroupReviewState } from './group-review.state';
import type {
  CreateGroupReview,
  GroupReviewOutcome,
} from './group-review.types';

export const GroupReviewArDef = AggregateDef.define({
  name: 'group-review',
  label: 'Круг пересмотра выпускников',
  description:
    'Когда организаторов школы последний раз спрашивали о выпускниках: одна запись на школу, ведёт её Job пересмотра.',
  state: GroupReviewState,
  events: GroupReviewEvents,
  errors: {},
});

/**
 * Агрегат круга пересмотра выпускников (В7): часы, по которым Job решает,
 * повторять ли вопрос. Кого спрашивать, решает `AlumniReviewDqs`; агрегат
 * только отмечает вопрос и публикует одно событие за прогон. Вопрос «некого
 * спрашивать» — `unchanged`: версия и `updatedAt` не растут, событий нет.
 * Часы — параметр `at` (DOM-14).
 *
 * @see group-review.ar.test.ts — вопрос, пустой круг, запись без метки
 */
export class GroupReviewAr extends Aggregate<typeof GroupReviewArDef> {
  private constructor(state: GroupReviewState) {
    super(GroupReviewArDef, state);
  }

  /**
   * Новый круг: вопроса ещё не было, `createdAt = updatedAt = at`, версия 0.
   * `uuid` — из входа: id круга выводит прикладной слой (ARC-02).
   */
  static create(
    { uuid }: CreateGroupReview,
    at: Timestamp,
  ): Result<GroupReviewAr, never> {
    return ok(new GroupReviewAr(GroupReviewAr.newState(uuid, at)));
  }

  /** Восстановление из хранилища — запись разобрана `GroupReviewArDef.state`. */
  static restore(snapshot: GroupReviewState): GroupReviewAr {
    return new GroupReviewAr(snapshot);
  }

  // ── Вопросы ──

  /** Когда организаторов спрашивали в прошлый раз; `undefined` — ни разу. */
  lastRequestedAt(): Timestamp | undefined {
    return this.state.requestedAt;
  }

  // ── Запись ──

  /**
   * Вопрос организаторам о `count` выпускниках: метка круга переезжает на `at`,
   * публикуется одно событие `requested`. Спрашивать некого — `unchanged`, без
   * записи и события.
   */
  request(count: number, at: Timestamp): Result<GroupReviewOutcome, never> {
    if (count === 0) return ok('unchanged');
    return this.change(at, (draft, emit) => {
      draft.requestedAt = at;
      emit(GroupReviewEvents.requested.make({ reviewId: this.uuid, count }));
      return ok('requested');
    });
  }
}
