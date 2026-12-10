import { LocalZone } from '@u7-scl/kernel';
import { TIME_ZONE_DATA } from '@u7-scl/ui';
import type { SchoolZone, TimeZoneRow } from './time-zone-choices.types';

/**
 * Часовые пояса экрана «Часовой пояс» для человека: строки выбора, город зоны
 * и её смещение от UTC. Список и города — описание модуля (`TIME_ZONE_DATA`);
 * зона вне списка показывается своим именем. Смещение — на момент `at`:
 * у зон с летним временем оно меняется.
 *
 * @see ./time-zone-choices.test.ts
 */
export class TimeZoneChoices {
  private constructor() {}

  /**
   * Строки выбора в порядке списка: «Город (смещение): имя зоны» на момент
   * `at`, отмечена текущая зона `current`. У зоны, чьё имя и есть название
   * (UTC), строка — просто название.
   */
  static rows(at: number, current: string | undefined): TimeZoneRow[] {
    return TIME_ZONE_DATA.map(({ value, label }) => ({
      timeZone: value,
      city: label,
      line:
        value === label
          ? label
          : `${label} (${TimeZoneChoices.offsetOf(value, at)}): ${value}`,
      current: value === current,
    }));
  }

  /**
   * Зона школы — первая в списке: по ней идёт время, пока своя зона не
   * задана. Единственное место, где это правило записано.
   */
  static school(at: number): SchoolZone {
    const [first] = TIME_ZONE_DATA;
    if (first === undefined) throw new Error('Список зон пуст');
    return {
      city: first.label,
      offset: TimeZoneChoices.offsetOf(first.value, at),
    };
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
