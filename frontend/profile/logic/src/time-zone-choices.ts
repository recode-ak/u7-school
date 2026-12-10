import { LocalZone } from '@u7-scl/kernel';
import { TIME_ZONE_DATA } from '@u7-scl/ui';
import type { TimeZoneChoice } from './time-zone-choices.types';

/**
 * Часовые пояса формы «Настройки» для человека: варианты поля, город зоны и
 * её смещение от UTC. Список и города — описание модуля (`TIME_ZONE_DATA`);
 * зона вне списка показывается своим именем. Смещение — на момент `at`:
 * у зон с летним временем оно меняется.
 *
 * @see ./time-zone-choices.test.ts
 */
export class TimeZoneChoices {
  private constructor() {}

  /** Варианты поля зоны в порядке списка: город и смещение на момент `at`. */
  static list(at: number): TimeZoneChoice[] {
    return TIME_ZONE_DATA.map(({ value, label }) => {
      const offset = TimeZoneChoices.offsetOf(value, at);
      return {
        value,
        label: label === offset ? label : `${label} (${offset})`,
      };
    });
  }

  /** Город зоны; зоны нет в списке — её имя. */
  static labelOf(zone: string): string {
    return TIME_ZONE_DATA.find((one) => one.value === zone)?.label ?? zone;
  }

  /** Смещение зоны от UTC на момент `at`: «UTC+5», «UTC». */
  static offsetOf(zone: string, at: number): string {
    return LocalZone.of(zone).offsetLabel(at);
  }
}
