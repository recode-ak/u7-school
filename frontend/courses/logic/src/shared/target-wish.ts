import { WishAr, WishSelectionDqs } from '@u7-scl/domain/wish/contract';
import { Availability } from 'dmg-ui';
import type {
  TargetWishData,
  WishRecord,
  WishTarget,
} from './target-wish.types';

/** Показ статуса желания в тексте: не активные статусы — «желания нет». */
const SHOWN: Record<WishRecord['status'], TargetWishData['wish']> = {
  expressed: 'expressed',
  pending: 'pending',
  confirmed: 'confirmed',
  cancelled: 'none',
  abandoned: 'none',
  fulfilled: 'none',
};

/**
 * Данные желания субъекта на цель для экранов курса и модуля: текущее желание
 * выбирает домен (`WishSelectionDqs`, D-72), что с ним можно сделать — отвечает
 * агрегат (`canConfirm`, `canCancel`); доступность действий читает эти признаки.
 */
export class TargetWish {
  private constructor() {}

  /** Данные желания: активного нет — `none`, «Хочу» доступно. */
  static of(
    wishes: readonly WishRecord[],
    userId: string,
    target: WishTarget,
  ): TargetWishData {
    const current = new WishSelectionDqs(
      wishes.map((wish) => WishAr.readonly(wish)),
    ).current(userId, target);
    if (current === undefined) {
      return {
        wish: 'none',
        canWant: true,
        canResume: false,
        canCancel: false,
      };
    }
    return {
      wish: SHOWN[current.view().status],
      canWant: false,
      canResume: current.canConfirm(),
      canCancel: current.canCancel(),
    };
  }

  /** Доступность «Хочу»: только без активного желания. */
  static want({ data }: { readonly data: TargetWishData }): Availability {
    return data.canWant ? Availability.yes() : Availability.hidden();
  }

  /** Доступность «Отменить»: только если агрегат разрешает. */
  static cancel({ data }: { readonly data: TargetWishData }): Availability {
    return data.canCancel ? Availability.yes() : Availability.hidden();
  }
}
