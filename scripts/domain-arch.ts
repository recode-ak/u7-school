/**
 * Данные проверок домена для `bun run arch:check` (D-97): приложение домена
 * для `ArchChecker` — из входа графа, и путь к реестру долга
 * `conductor/debt/code.md`.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import { OpenSchoolGraph } from './open-school.graph';

const ROOT = join(import.meta.dir, '..');
const layout = await GenLayout.read(ROOT);

/**
 * Входные адаптеры (ARC-08): `src` раннеров `runners/*` и пакетов набора UI
 * `ui/*`, по алфавиту в каждом. Набор UI — часть входных адаптеров (D-OS-1);
 * в строке нарушения ARC-08 движок называет его «раннером».
 */
const RUNNERS = ['runners', 'ui'].flatMap((base) =>
  readdirSync(join(ROOT, base), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(ROOT, base, d.name, 'src'))
    .sort(),
);

/**
 * Приложение домена проекта (D-97, D-45, D-52): состав — из входа графа
 * (`AppDef`), пути модулей — из `gen` `dmg-core.json` через `GenLayout`.
 * Вход модуля для других — `contract.ts`. Корень сборки — `@u7-scl/app`
 * (ARC-07), входные адаптеры — `runners/*` и `ui/*` (ARC-08); тесты вне `src`
 * не проверяются.
 * Каталог домена без модуля в `AppDef` — ARC-05 (`checkDomainDirs`).
 */
export const DomainArch: ArchApp = {
  ...OpenSchoolGraph,
  layout: (m) => layout.module(m),
  entry: 'contract',
  root: join(ROOT, 'platform/app/src'),
  runners: RUNNERS,
};

export const DEBT_MD = 'conductor/debt/code.md';
