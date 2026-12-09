/**
 * Тесты приложения UI, кода экрана и кода уведомления не читают Def как
 * данные (TST-09): состав и схему Def держат граф (`arch:check`) и снимок
 * `docs/state`, поведение — ветки кода экрана или уведомления.
 * Исполняет `arch:check`.
 * @see ./ui-app-test-scanner.test.ts
 */

import type { SourceFile } from 'dmg-core/arch';
import { LineScanner } from './line-scanner';

/** Корень правила: `*.ui-app.test.ts`, `*.scode.test.ts`, `*.ncode.test.ts` (NM-01 `dmg-ui`). */
const UI_TEST = /\.(ui-app|scode|ncode)\.test\.ts$/;

/** Признаки чтения Def как данных; `Def.at(…)` — адрес для сценария, разрешён. */
const PATTERNS: readonly RegExp[] = [
  /\w+Def\.(entries|outcomes|actions|screens|stories|notifications|modules|params|leads|normalize)\b/,
  /Object\.(keys|values|entries)\(\s*[\w.]*Def\b/,
  /\bids\.(screen|story|notification)\(/,
];

const REASON =
  'тест состава и схем Def в тестах приложения UI, кода экрана и уведомления не пишется; состав держит граф (arch:check) и снимок docs/state, поведение — ветки кода';

/** Сканер тестов `*.ui-app.test.ts`, `*.scode.test.ts`, `*.ncode.test.ts`: чтение Def как данных. */
export class UiAppTestScanner extends LineScanner {
  constructor() {
    super('TST-09', REASON, PATTERNS, (file: SourceFile) =>
      UI_TEST.test(file.path),
    );
  }
}
