import type { StreamProgressSummary } from '@u7-scl/domain/stream/contract';
import { ModuleOutcomeWords } from './module-outcome-words';

/** Строки итогов в порядке показа: подпись и поле сводки; слова итога — `ModuleOutcomeWords`. */
const OUTCOME_LINES: readonly {
  readonly label: string;
  readonly field: 'passed' | 'notMastered' | 'unfinished' | 'left';
}[] = [
  { label: `✅ ${ModuleOutcomeWords.of('advanced')}:`, field: 'passed' },
  {
    label: `🟡 ${ModuleOutcomeWords.of('not_advanced')}:`,
    field: 'notMastered',
  },
  { label: `❌ ${ModuleOutcomeWords.of('unfinished')}:`, field: 'unfinished' },
  { label: '🚪 выбыли:', field: 'left' },
];

/**
 * Разбивка студентов потока по положению — слова шапки «Студентов» и карточки
 * «Менторство»: только ненулевые строки, без отступа. Ждущие итога входят в
 * учащихся — названы в той же строке. «Студентов — N» и статус потока в блок
 * не входят: их ставит экран.
 */
export class StreamBreakdownLines {
  private constructor() {}

  /** Строки в порядке показа: учатся, итоги, выбыли. */
  static of(summary: StreamProgressSummary): string[] {
    const lines: string[] = [];
    if (summary.studying > 0) {
      const waiting =
        summary.awaitingOutcome > 0
          ? ` (из них ⏳ ждут итога: ${summary.awaitingOutcome})`
          : '';
      lines.push(`📚 учатся: ${summary.studying}${waiting}`);
    }
    for (const { label, field } of OUTCOME_LINES) {
      if (summary[field] > 0) lines.push(`${label} ${summary[field]}`);
    }
    return lines;
  }
}
