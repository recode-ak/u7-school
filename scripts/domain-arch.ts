/**
 * `ArchApp` проекта для `bun run arch:check` (D-107, D-108, D-111, D-UI-117):
 * состав — из входа графа, каталоги и места слоёв поставщиков — `.dmg/config.json`
 * (`gen`, `layers`; слой без места — ARC-13 `ArchChecker`), раннеры — единицы
 * `workspaces` без слоя, вход графа (ARC-16), реестр долга.
 */
import { join, relative } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import type { GraphApp } from 'dmg-core/graph';
import { OpenSchoolGraph } from './open-school.graph';

/** Реестр долга кода от корня проекта (ARC-12, `DebtChecker` и `ArchApp.debt`). */
export const DEBT_MD = 'docs/roadmap/debt/code.md';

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
    const config = await GenLayout.read(root);
    const layout = config.dirs();
    const layers = config.layerDirs();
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
}

/** Приложение проекта для `arch:check`. */
export const DomainArch: ArchApp = await OpenSchoolArch.at(
  join(import.meta.dir, '..'),
);
