/**
 * `ArchApp` проекта для `bun run arch:check` (D-107, D-108, D-111 `dmg-core`,
 * D-UI-117 `dmg-ui`): состав — из входа графа, каталоги слоёв — `gen`
 * `.dmg/config.json` и места слоёв фронта, раннеры — единицы `workspaces` без
 * слоя, файл входа графа (ARC-16) и реестр долга. Места — от корня проекта:
 * тест собирает то же приложение на мини-монорепо раскладки проекта.
 */
import { join, relative } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import type { GraphApp } from 'dmg-core/graph';
import { OpenSchoolGraph } from './open-school.graph';

/** Реестр долга кода от корня проекта (ARC-12, `DebtChecker` и `ArchApp.debt`). */
export const DEBT_MD = 'conductor/debt/code.md';

/** Каталоги единиц-раннеров: процессы и инструменты авторов (CLI). */
const RUNNER_DIRS = ['runners/', 'authoring/'];

/** Конфиг проверок проекта над корнем `root`. */
export class OpenSchoolArch {
  private constructor() {}

  /**
   * Единица `workspaces` — в каталоге слоя (`gen`, поставщики `graph`) или
   * раннер целиком: тесты и скрипты раннера тоже под ARC-08 (D-OS-6).
   * Единица без оси — отказ: вне слоёв её импорты не проверялись бы.
   */
  static async at(
    root: string,
    graph: GraphApp = OpenSchoolGraph,
  ): Promise<ArchApp> {
    const layout = (await GenLayout.read(root)).dirs();
    const layers = OpenSchoolArch.frontLayers(root, graph);
    const places = [
      layout.kernel,
      layout.domain,
      layout.backend,
      layout.assembly,
      ...Object.values(layers).flat(),
    ].map((place) => OpenSchoolArch.unitPattern(relative(root, place)));
    const runners: string[] = [];
    for (const unit of await OpenSchoolArch.units(root)) {
      if (places.some((place) => place.test(unit))) continue;
      if (!RUNNER_DIRS.some((dir) => unit.startsWith(dir))) {
        throw new Error(
          `OpenSchoolArch: единица ${unit} без оси — не каталог слоя (gen, поставщики графа) и не раннер (${RUNNER_DIRS.join(', ')})`,
        );
      }
      runners.push(join(root, unit));
    }
    return {
      ...graph,
      entry: 'contract',
      project: root,
      layout,
      runners,
      layers,
      graphEntry: join(root, 'scripts/open-school.graph.ts'),
      debt: { root, code: DEBT_MD, idPrefix: 'C-DEBT' },
    };
  }

  /** Каталоги единиц `workspaces` от корня, по алфавиту. */
  private static async units(root: string): Promise<string[]> {
    const { workspaces } = await Bun.file(join(root, 'package.json')).json();
    const found: string[] = [];
    for (const pattern of workspaces as string[]) {
      const glob = new Bun.Glob(`${pattern}/package.json`);
      for (const path of glob.scanSync(root)) {
        if (!path.includes('node_modules/')) found.push(path.slice(0, -13));
      }
    }
    return found.sort();
  }

  /** Каталог единицы слоя: часть места до `/src`, `{m}` — один сегмент. */
  private static unitPattern(place: string): RegExp {
    const unit = place.slice(0, place.indexOf('/src'));
    const escaped = unit.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    return new RegExp(`^${escaped.replace('{m}', '[^/]+')}$`);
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
