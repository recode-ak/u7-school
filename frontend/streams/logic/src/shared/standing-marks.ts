import type { Standing } from '@u7-scl/domain/stream/contract';
import type { StudyRecordStateName } from '@u7-scl/ui';
import type { LegendItem } from './standing-marks.types';

/** Значки положений в порядке легенды: от внимания к выбывшим. */
const MARKS: Readonly<Record<Standing, string>> = {
  critical: '🛑',
  awaiting_outcome: '⏳',
  lagging: '⚠️',
  on_track: '🏃',
  passed: '✅',
  not_mastered: '🟡',
  unfinished: '❌',
  left: '🚫',
};

/** Положение закрытой записи по состоянию: у живой оно зависит от отставания. */
const CLOSED_STANDING: Readonly<
  Partial<Record<StudyRecordStateName, Standing>>
> = {
  advanced: 'passed',
  notAdvanced: 'not_mastered',
  unfinished: 'unfinished',
  left: 'left',
  programDone: 'awaiting_outcome',
  waiting: 'on_track',
};

/** Положения в порядке легенды. */
const ORDER = Object.keys(MARKS) as readonly Standing[];

/**
 * Значки положения студента в списке потока и выбор значков легенды. Положение
 * приходит из домена, класс только подбирает значок; слова легенды — дело
 * представления канала.
 */
export class StandingMarks {
  private constructor() {}

  /** Значок строки списка. */
  static mark(standing: Standing): string {
    return MARKS[standing];
  }

  /**
   * Положение записи, когда списка потока нет: по состоянию записи и уровню
   * отставания из её карточки. Те же положения, что отдаёт `getStreamProgress`.
   */
  static standingOf(
    state: StudyRecordStateName,
    lagLevel: 'critical' | 'lagging' | 'on_track',
  ): Standing {
    return CLOSED_STANDING[state] ?? lagLevel;
  }

  /** Значки показанных положений без повторов в порядке таблицы; положений нет — пусто. */
  static legend(shown: readonly Standing[]): LegendItem[] {
    return ORDER.filter((standing) => shown.includes(standing)).map(
      (standing) => ({ mark: MARKS[standing], standing }),
    );
  }
}
