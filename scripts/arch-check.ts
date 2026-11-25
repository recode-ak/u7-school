/**
 * Контрактные проверки архитектуры (TST-06): граф Def, слои и единицы выноса.
 *
 *   bun run arch:check
 *
 * Приложение — `DomainArch` (`ArchChecker` пакета: Def, слои, ARC-12…16);
 * отчёт — `reportArchCheck`. Проверки проекта сверх пакета — `runProjectChecks`:
 * поля записей долга (`DebtChecker`) и код UI (`UiCodeScanner`, D-OS-1).
 * Код выхода 1, если нарушения есть.
 */
import { Glob } from 'bun';
import {
  type ArchApp,
  DebtChecker,
  type DebtLayout,
  RULES_DOC,
  reportArchCheck,
} from 'dmg-core/arch';
import { DEBT_MD, DomainArch } from './domain-arch';
import { UiCodeScanner } from './ui-code-scanner';

/** Приложения под проверкой (D-97): состав — из входа графа. */
export const ARCH_APPS: readonly ArchApp[] = [DomainArch];

/**
 * Раскладка долга для `DebtChecker` (ARC-12): исходники пакетов (с тестами в
 * `src`) и скрипты без их тестов — в них маркеры долга встречаются как данные.
 */
const DEBT_LAYOUT: DebtLayout = {
  code: [
    '{platform,backend,authoring,runners,ui}/*/src/**/*.ts',
    'scripts/**/*.ts',
  ],
  exclude: ['scripts/**/*.test.ts'],
  registries: {
    code: DEBT_MD,
    tests: 'conductor/debt/tests.md',
    product: 'conductor/debt/product.md',
  },
};

/** Проверка долга пакета: префикс `C-DEBT`, маркеры временности в `scripts/` не ищутся. */
const DEBT_CHECKER = new DebtChecker({
  idPrefix: 'C-DEBT',
  tempMarkers: { skip: ['scripts/**'] },
  registryPaths: DEBT_LAYOUT.registries,
});

/** Сборка: её вход `@u7-scl/assembly` каналу UI открыт (D-OS-1). */
const ASSEMBLY_DIR = 'runners/assembly/';

/** Имя пакета раннера по каталогу `runners/<r>/`, без сборки — каналу UI закрыты по имени (D-OS-1). */
async function runnerPackages(root: string): Promise<Record<string, string>> {
  const byDir: Record<string, string> = {};
  for await (const path of new Glob('runners/*/package.json').scan(root)) {
    const dir = path.slice(0, -'package.json'.length);
    if (dir === ASSEMBLY_DIR) continue;
    byDir[dir] = (await Bun.file(`${root}/${path}`).json()).name;
  }
  return byDir;
}

/**
 * Проверки проекта сверх `ArchChecker`: поля записей долга и код UI (D-OS-1)
 * по исходникам раскладки долга. Возвращает строки нарушений.
 */
export async function runProjectChecks(root = '.'): Promise<string[]> {
  const input = await DebtChecker.read(root, DEBT_LAYOUT);
  return [
    ...DEBT_CHECKER.report(input),
    ...new UiCodeScanner(await runnerPackages(root)).check(input.code),
  ];
}

if (import.meta.main) {
  const code = reportArchCheck(ARCH_APPS, console.log);
  const project = await runProjectChecks();
  console.log(`arch:check project: нарушений — ${project.length}`);
  for (const line of project) console.log(line);
  // reportArchCheck уже напечатал ссылку, если нарушения были у приложений.
  if (project.length > 0 && code === 0)
    console.log(`Правила по ID: ${RULES_DOC}`);
  process.exit(code === 0 && project.length === 0 ? 0 : 1);
}
