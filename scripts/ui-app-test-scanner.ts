/**
 * Тест рядом с `*.ui-app.ts` не читает Def как данные (TST-09): состав и схему
 * Def держит граф (`arch:check`), поведение — тест кода экрана или сторис.
 * Исполняет `arch:check`.
 * @see ./ui-app-test-scanner.test.ts
 */

import type { SourceFile } from 'dmg-core/arch';
import { LineScanner } from './line-scanner';

/** Корень правила: ровно `*.ui-app.test.ts` (NM-01 `dmg-ui`). */
const UI_APP_TEST = /\.ui-app\.test\.ts$/;

/** Признаки чтения Def как данных; `Def.at(…)` — адрес для сценария, разрешён. */
const PATTERNS: readonly RegExp[] = [
  /\w+Def\.(entries|outcomes|actions|screens|stories|notifications|modules|params|leads|normalize)\b/,
  /Object\.(keys|values|entries)\(\s*[\w.]*Def\b/,
  /\bids\.(screen|story|notification)\(/,
];

const REASON =
  'тест состава и схем Def в *.ui-app.test.ts не пишется; состав держит граф (arch:check), поведение — тест кода экрана или сторис';

/** Сканер тестов `*.ui-app.test.ts`: чтение Def как данных. */
export class UiAppTestScanner extends LineScanner {
  constructor() {
    super('TST-09', REASON, PATTERNS, (file: SourceFile) =>
      UI_APP_TEST.test(file.path),
    );
  }
}
