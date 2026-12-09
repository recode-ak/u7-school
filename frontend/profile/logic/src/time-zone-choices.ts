import { TIME_ZONE_DATA } from '@u7-scl/ui';
import type { TimeZoneChoice } from './time-zone-choices.types';

/**
 * Часовые пояса формы «Настройки» для человека: варианты поля и город зоны.
 * Список и метки — описание модуля (`TIME_ZONE_DATA`); зона вне списка
 * показывается своим именем.
 */
export class TimeZoneChoices {
  private constructor() {}

  /** Варианты поля зоны в порядке списка. */
  static list(): TimeZoneChoice[] {
    return TIME_ZONE_DATA.map(({ value, label }) => ({ value, label }));
  }

  /** Город зоны; зоны нет в списке — её имя. */
  static labelOf(zone: string): string {
    return TIME_ZONE_DATA.find((one) => one.value === zone)?.label ?? zone;
  }
}
