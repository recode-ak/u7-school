import type { StreamStudentsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';

type Legend = DataOf<typeof StreamStudentsScreenDef>['legend'];

/** Слова легенды по положению: мягкие, без оценок. */
const WORDS: Readonly<Record<Legend[number]['standing'], string>> = {
  critical: 'долгая пауза',
  awaiting_outcome: 'программа пройдена, ждёт итога',
  lagging: 'пауза или темп ниже, чем у группы',
  on_track: 'учится в темпе',
  passed: 'модуль пройден',
  not_mastered: 'пройден, но не освоен',
  unfinished: 'модуль не пройден',
  left: 'выбыл',
};

/** Легенда значков списка студентов словами канала: «значок слова · …». */
export class StandingLegend {
  private constructor() {}

  static text(legend: Legend): string {
    return legend
      .map((item) => `${item.mark} ${WORDS[item.standing]}`)
      .join(' · ');
  }
}
