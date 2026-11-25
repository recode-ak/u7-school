/**
 * Контрактные проверки архитектуры (TST-06): граф Def и файлы модулей.
 *
 *   bun run arch:check
 *
 * Отчёт по приложениям — `reportArchCheck` пакета: каждое нарушение — строка
 * с ID правила, при нарушениях — путь к каталогу правил пакета. Код выхода 1,
 * если нарушения есть (по приложениям или проверкам домена).
 */

import { readdirSync } from 'node:fs';
import { OpenSchoolAppDef } from '@u7-scl/domain';
import { Glob } from 'bun';
import {
  type ArchApp,
  ArchChecker,
  DebtChecker,
  type DebtLayout,
  RULES_DOC,
  reportArchCheck,
} from 'dmg-core/arch';
import { ExampleArch } from 'dmg-core/testing';
import { DEBT_MD, DomainArch } from './domain-arch';
import {
  checkContractImports,
  checkDomainDirs,
  checkDomainGraph,
  checkDomainImports,
  checkModuleImports,
  type DomainFile,
  domainGraphOf,
} from './domain-check';
import { PackageEntries } from './package-entries';
import { UiCodeScanner } from './ui-code-scanner';

/**
 * Приложения под проверкой по Def и файлам модулей (D-97): состав приложения —
 * из входа графа. Правила проекта для домена (импорты D-45, каталоги, граф,
 * долг) — в `runDomainCheck`; каталог без модуля в `AppDef` — ARC-05.
 */
export const ARCH_APPS: readonly ArchApp[] = [ExampleArch, DomainArch];

/**
 * Исходники проверок домена и долга: все пакеты и скрипты (без тестов
 * скриптов — в них маркеры долга встречаются как данные).
 */
const SOURCE_GLOBS = [
  '{platform,backend,authoring,runners,ui}/*/src/**/*.ts',
  'scripts/**/*.ts',
];
const SOURCE_EXCLUDE = 'scripts/**/*.test.ts';

/** Исходники по `SOURCE_GLOBS` без `SOURCE_EXCLUDE`. */
export async function readPackageSources(root = '.'): Promise<DomainFile[]> {
  const files: DomainFile[] = [];
  const excluded = new Glob(SOURCE_EXCLUDE);
  for (const pattern of SOURCE_GLOBS) {
    for await (const path of new Glob(pattern).scan(root)) {
      if (excluded.match(path)) continue;
      files.push({ path, text: await Bun.file(`${root}/${path}`).text() });
    }
  }
  return files;
}

/** Имена пакетов корня сборки и раннеров (`runners/*`, сборка — `runners/assembly`) — ARC-06. */
export async function assemblyPackages(root: string): Promise<string[]> {
  const paths: string[] = [];
  for await (const path of new Glob('runners/*/package.json').scan(root)) {
    paths.push(path);
  }
  const names = await Promise.all(
    paths.map(async (p) => (await Bun.file(`${root}/${p}`).json()).name),
  );
  return names.sort();
}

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

/** Исходники приложений для ARC-04 (D-45): код и тесты `runners/*`. */
async function readAppSources(root: string): Promise<DomainFile[]> {
  const files: DomainFile[] = [];
  for (const pattern of [
    'runners/*/src/**/*.{ts,tsx}',
    'runners/*/tests/**/*.{ts,tsx}',
  ]) {
    for await (const path of new Glob(pattern).scan(root)) {
      files.push({ path, text: await Bun.file(`${root}/${path}`).text() });
    }
  }
  return files;
}

/** Файлы без повторов по пути (`src` раннеров есть в обоих наборах). */
function uniqueByPath(files: readonly DomainFile[]): DomainFile[] {
  return [...new Map(files.map((f) => [f.path, f])).values()];
}

/**
 * Раскладка долга для `DebtChecker` (ARC-12): код — как в `readPackageSources`,
 * реестры — `conductor/debt/` (README долга).
 */
const DEBT_LAYOUT: DebtLayout = {
  code: SOURCE_GLOBS,
  exclude: [SOURCE_EXCLUDE],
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

/** Сверка кода с реестрами долга `conductor/debt/` (`DebtChecker` пакета). */
export async function runDebtCheck(root = '.'): Promise<string[]> {
  return DEBT_CHECKER.report(await DebtChecker.read(root, DEBT_LAYOUT));
}

/** Внешние пакеты, которые код проекта импортирует только по входам: пакет → ID решения. */
const ENTRY_PACKAGES = { 'dmg-ui': 'D-UI-1' } as const;

/**
 * Импорт внешних пакетов мимо входов (`ENTRY_PACKAGES`): исходники `SOURCE_GLOBS`
 * (тесты рядом с кодом в `src` — тоже) и `src`/`tests` раннеров.
 */
async function runEntriesCheck(
  root: string,
  files: readonly DomainFile[],
): Promise<string[]> {
  const out: string[] = [];
  for (const [name, rule] of Object.entries(ENTRY_PACKAGES)) {
    out.push(
      ...(await PackageEntries.installed(name, rule, root)).check(files),
    );
  }
  return out;
}

/**
 * Проверки домена: Def, импорты домена и прикладных пакетов, граф, долг;
 * заодно — импорт внешних пакетов только по входам и код UI (D-OS-1).
 * Возвращает строки нарушений.
 */
export async function runDomainCheck(root = '.'): Promise<string[]> {
  const code = await readPackageSources(root);
  const appCode = await readAppSources(root);
  const graph = domainGraphOf(OpenSchoolAppDef.modules);
  const dirs = readdirSync(`${root}/platform/domain/src`, {
    withFileTypes: true,
  })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const modules = OpenSchoolAppDef.modules.map((m) => m.name);
  return [
    ...ArchChecker.defsOf(OpenSchoolAppDef.modules).report(),
    ...checkContractImports([...code, ...appCode], modules),
    ...checkDomainDirs(dirs, graph),
    ...checkDomainGraph(graph),
    ...checkDomainImports(code, graph),
    ...checkModuleImports(code, await assemblyPackages(root)),
    ...(await runDebtCheck(root)),
    ...(await runEntriesCheck(root, uniqueByPath([...code, ...appCode]))),
    ...new UiCodeScanner(await runnerPackages(root)).check(code),
  ];
}

if (import.meta.main) {
  const code = reportArchCheck(ARCH_APPS, console.log);
  const domain = await runDomainCheck();
  console.log(`arch:check domain: нарушений — ${domain.length}`);
  for (const line of domain) console.log(line);
  // reportArchCheck уже напечатал ссылку, если нарушения были у приложений.
  if (domain.length > 0 && code === 0)
    console.log(`Правила по ID: ${RULES_DOC}`);
  process.exit(code === 0 && domain.length === 0 ? 0 : 1);
}
