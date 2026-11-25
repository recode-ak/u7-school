/**
 * `ArchApp` проекта для `bun run arch:check` (D-107, D-108, D-111 `dmg-core`,
 * D-UI-117 `dmg-ui`): состав — из входа графа, каталоги слоёв — `gen`
 * `dmg-core.json` и места слоёв фронта, раннеры, файл входа графа (ARC-16) и
 * реестр долга. Места — от корня проекта: тест собирает то же приложение на
 * мини-монорепо раскладки проекта.
 */
import { join } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import type { GraphApp } from 'dmg-core/graph';
import { OpenSchoolGraph } from './open-school.graph';

/** Реестр долга кода от корня проекта (ARC-12, `DebtChecker` и `ArchApp.debt`). */
export const DEBT_MD = 'conductor/debt/code.md';

/** Конфиг проверок проекта над корнем `root`. */
export class OpenSchoolArch {
  private constructor() {}

  /**
   * Раннеры-процессы — бот целиком: тесты и скрипты раннера тоже под
   * ARC-08 (D-OS-6). Набор UI `ui/open-school` — раннером до раскладки
   * фронта (D-OS-1). Слои фронта — от поставщиков `graph`.
   */
  static async at(
    root: string,
    graph: GraphApp = OpenSchoolGraph,
  ): Promise<ArchApp> {
    const layout = await GenLayout.read(root);
    return {
      ...graph,
      entry: 'contract',
      project: root,
      layout: layout.dirs(),
      runners: [join(root, 'runners/u7-bot'), join(root, 'ui/open-school/src')],
      layers: OpenSchoolArch.frontLayers(root, graph),
      graphEntry: join(root, 'scripts/open-school.graph.ts'),
      debt: { root, code: DEBT_MD, idPrefix: 'C-DEBT' },
    };
  }

  /**
   * Каталоги слоёв, объявленных поставщиками графа (D-UI-117): место — по
   * имени слоя, как пакеты `monorepo` (`naming.md` §2 `dmg-ui`). Слой с
   * другим именем — отказ: его место проекту не известно.
   */
  private static frontLayers(
    root: string,
    graph: GraphApp,
  ): Record<string, string[]> {
    const names = (graph.providers ?? []).flatMap((provider) =>
      (provider.layers?.() ?? []).map((layer) => layer.name),
    );
    return Object.fromEntries(
      names.map((name) => [name, [join(root, OpenSchoolArch.placeOf(name))]]),
    );
  }

  private static placeOf(layer: string): string {
    if (layer === 'ui') return 'platform/ui/src';
    if (layer === 'fe-app') return 'frontend/app/src';
    if (layer === 'fe-logic') return 'frontend/{m}/logic/src';
    const channel = /^fe-(.+)$/.exec(layer)?.[1];
    if (channel !== undefined) return `frontend/{m}/${channel}/src`;
    const kit = /^(.+)-kit$/.exec(layer)?.[1];
    if (kit !== undefined) return `frontend/${kit}-kit/src`;
    throw new Error(`OpenSchoolArch: место слоя ${layer} не известно`);
  }
}

/** Приложение проекта для `arch:check`. */
export const DomainArch: ArchApp = await OpenSchoolArch.at(
  join(import.meta.dir, '..'),
);
