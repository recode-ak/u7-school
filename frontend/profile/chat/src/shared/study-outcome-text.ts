import { ModuleOutcomeWords } from '@u7-scl/fe-app';
import type { StudyOutcomeVo } from '@u7-scl/ui';

type Status = StudyOutcomeVo['status'];
type Cause = NonNullable<StudyOutcomeVo['cause']>;

/**
 * Слова исхода участия в потоке на карточке человека: статус участника, у
 * ушедшего — по причине ухода; ушёл без записанной причины — «ушёл». Итог по
 * модулю — словами `ModuleOutcomeWords` (`fe-app`).
 *
 * @see ./study-outcome-text.test.ts
 */
export class StudyOutcomeText {
  private static readonly STATUS: Readonly<Record<Status, string>> = {
    enrolled: 'зачислен',
    active: 'учится',
    advanced: ModuleOutcomeWords.of('advanced'),
    not_advanced: ModuleOutcomeWords.of('not_advanced'),
    unfinished: ModuleOutcomeWords.of('unfinished'),
    abandoned: 'ушёл',
  };

  private static readonly CAUSE: Readonly<Record<Cause, string>> = {
    voluntary: 'ушёл сам',
    by_mentor: 'снят ментором',
    inactivity: 'снят за бездействие',
  };

  private constructor() {}

  /** Слова исхода: причина ухода уточняет «ушёл». */
  static of(outcome: StudyOutcomeVo): string {
    return outcome.status === 'abandoned' && outcome.cause !== undefined
      ? StudyOutcomeText.CAUSE[outcome.cause]
      : StudyOutcomeText.STATUS[outcome.status];
  }
}
