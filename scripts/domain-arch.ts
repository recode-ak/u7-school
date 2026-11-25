/**
 * `ArchApp` проекта для `bun run arch:check` (D-107, D-108, D-111 `dmg-core`):
 * состав — из входа графа, каталоги слоёв — `gen` `dmg-core.json`, раннеры,
 * файл входа графа (ARC-16) и реестр долга. Места — от корня проекта: тест
 * собирает то же приложение на мини-монорепо раскладки проекта.
 */
import { join } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import { OpenSchoolGraph } from './open-school.graph';

/** Реестр долга кода от корня проекта (ARC-12, `DebtChecker` и `ArchApp.debt`). */
export const DEBT_MD = 'conductor/debt/code.md';

/** Конфиг проверок проекта над корнем `root`. */
export class OpenSchoolArch {
  private constructor() {}

  /**
   * Раннеры-процессы — бот целиком: тесты и скрипты раннера тоже под
   * ARC-08 (D-OS-6). Набор UI `ui/open-school` — раннером до раскладки
   * фронта (D-OS-1): слоя фронта в `dmg-ui` 0.5.1 нет.
   */
  static async at(root: string): Promise<ArchApp> {
    const layout = await GenLayout.read(root);
    return {
      ...OpenSchoolGraph,
      entry: 'contract',
      project: root,
      layout: layout.dirs(),
      runners: [join(root, 'runners/u7-bot'), join(root, 'ui/open-school/src')],
      graphEntry: join(root, 'scripts/open-school.graph.ts'),
      debt: { root, code: DEBT_MD, idPrefix: 'C-DEBT' },
    };
  }
}

/** Приложение проекта для `arch:check`. */
export const DomainArch: ArchApp = await OpenSchoolArch.at(
  join(import.meta.dir, '..'),
);
