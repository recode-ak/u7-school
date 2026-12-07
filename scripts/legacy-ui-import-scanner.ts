/**
 * Снятые пути старого UI не возвращаются в раннер (D-OS-14): признак — цель
 * импорта под `runners/` (legacy-ui, bridge, core, controllers, транспорт и
 * сессии старого механизма). Исполняет `arch:check`.
 * @see ./legacy-ui-import-scanner.test.ts
 */

import type { SourceFile } from 'dmg-core/arch';
import { ImportTargets } from './import-targets';

/** Каталог, целиком снятый. */
const BANNED_DIR = 'legacy-ui';
/** Каталоги раннера под `src/`, снятые вместе со старым механизмом. */
const BANNED_SRC_DIRS: readonly string[] = ['core', 'bridge', 'controllers'];
/** Токен имени, снятый целиком (`bridge-world`, `bridge.codes`; не `abridged`). */
const BANNED_TOKEN = 'bridge';
/** Ядра имён файлов старого механизма (имя до первой точки). Новые запреты — сюда. */
const STALE_FILES: readonly string[] = [
  'bot-transport',
  'test-bot-transport',
  'json-bot-session-repo',
  'json-file-repo',
  'short-id',
  'legacy-bot-routes',
  'create-ui-app',
  'visitor-id',
  'dispatch-uc',
  'app-codes',
  'waiting-input',
];

const REASON =
  'снятый путь старого UI (legacy-ui, bridge, core, controllers, транспорт и сессии старого механизма) в раннер не возвращается; экраны и беседа — dmg-ui, `src/ui`';

const SRC_RE = /^runners\/[^/]+\/src\/([^/]+)/;

/** Сканер импортов снятых путей старого UI. */
export class LegacyUiImportScanner {
  private readonly targets: ImportTargets;

  /** @param runnerPackages — имя пакета раннера по каталогу `runners/<r>/`. */
  constructor(runnerPackages: Readonly<Record<string, string>>) {
    this.targets = new ImportTargets(runnerPackages);
  }

  /** Строки нарушений `<файл>:<строка>: import '<спец>' — D-OS-14: <почему>`. */
  check(files: readonly SourceFile[]): string[] {
    return files.flatMap((file) =>
      this.targets.importsOf(file.text).flatMap(({ spec, line }) => {
        const target = this.targets.target(file.path, spec);
        if (target === null || !LegacyUiImportScanner.banned(target)) return [];
        return [`${file.path}:${line}: import '${spec}' — D-OS-14: ${REASON}`];
      }),
    );
  }

  /** Цель под `runners/` с признаком снятого пути. */
  private static banned(target: string): boolean {
    if (!target.startsWith('runners/')) return false;
    const segments = target.split('/');
    if (segments.includes(BANNED_DIR)) return true;
    const top = SRC_RE.exec(target)?.[1];
    if (top !== undefined && BANNED_SRC_DIRS.includes(top)) return true;
    if (
      segments.some((s) =>
        LegacyUiImportScanner.nameCore(s).split('-').includes(BANNED_TOKEN),
      )
    ) {
      return true;
    }
    const last = LegacyUiImportScanner.nameCore(segments.at(-1) ?? '');
    // `./x/index` — это каталог `x`: имя файла несёт родительский сегмент.
    const name = last === 'index' ? (segments.at(-2) ?? '') : last;
    return STALE_FILES.includes(LegacyUiImportScanner.nameCore(name));
  }

  /** Ядро имени сегмента: до первой точки. */
  private static nameCore(segment: string): string {
    return segment.split('.')[0] ?? '';
  }
}
