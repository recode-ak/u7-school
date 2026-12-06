import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { Visible } from '@u7-scl/fe-app';
import { Availability } from 'dmg-ui';
import type { OutcomeAccess, OutcomeAction } from './student-outcome.types';

/**
 * Доступность действий экрана «Итог» по правам и положению записи. Нет права
 * управлять потоком — действие скрыто. Ушедшему не нужно ни одно действие —
 * скрыты все четыре; снятие скрыто и после итога. Итог зачисленному, не
 * начавшему, отключён с текстом ошибки домена, которую вернула бы команда. Граница
 * остаётся за Policy UC: скрытие её не заменяет.
 */
export class OutcomeAvailability {
  private constructor() {}

  static of(access: OutcomeAccess, action: OutcomeAction): Availability {
    if (!access.canManage) return Visible.when(false);
    return action === 'outcome'
      ? OutcomeAvailability.outcome(access)
      : OutcomeAvailability.abandon(access);
  }

  private static outcome({ state }: OutcomeAccess): Availability {
    if (state === 'left') return Visible.when(false);
    return state === 'enrolled'
      ? Availability.disabled(StudentErrors.NOT_COMPLETABLE.label)
      : Availability.yes();
  }

  private static abandon({ state }: OutcomeAccess): Availability {
    return Visible.when(state === 'enrolled' || state === 'studying');
  }
}
