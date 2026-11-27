import { Availability } from 'dmg-ui';

/**
 * Доступность действия по признаку данных: уровня нет, соседа нет, строк нет —
 * действие не показывается, а не отключается с причиной.
 */
export class Visible {
  private constructor() {}

  /** Признак выполнен — доступно, иначе скрыто. */
  static when(condition: boolean): Availability {
    return condition ? Availability.yes() : Availability.hidden();
  }
}
