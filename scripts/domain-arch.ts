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

/** Корень сборки (ARC-07): собирает реализации, поэтому не раннер (D-OS-4). */
const ASSEMBLY = join(ROOT, 'runners/assembly/src');

/**
 * Входные адаптеры (ARC-08): `src` раннеров `runners/*` без сборки и пакетов
 * набора UI `ui/*`, по алфавиту в каждом. Сборка среди раннеров дала бы ARC-08
 * на её импортах `be-*` и выключила бы ARC-07: движок не проверяет корень,
 * попавший в раннеры. Набор UI — часть входных адаптеров (D-OS-1); в строке
 * нарушения ARC-08 движок называет его «раннером».
 */
const RUNNERS = ['runners', 'ui'].flatMap((base) =>
  readdirSync(join(ROOT, base), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(ROOT, base, d.name, 'src'))
    .filter((dir) => dir !== ASSEMBLY)
    .sort(),
);

/**
 * Приложение домена проекта (D-97, D-45, D-52): состав — из входа графа
 * (`AppDef`), пути модулей — из `gen` `dmg-core.json` через `GenLayout`.
 * Вход модуля для других — `contract.ts`. Корень сборки — `@u7-scl/assembly`
 * (ARC-07), входные адаптеры — `runners/*` без сборки и `ui/*` (ARC-08);
 * тесты вне `src` не проверяются.
 * Каталог домена без модуля в `AppDef` — ARC-05 (`checkDomainDirs`).
 */
export const DomainArch: ArchApp = {
  ...OpenSchoolGraph,
  layout: (m) => layout.module(m),
  entry: 'contract',
  root: ASSEMBLY,
  runners: RUNNERS,
};

export const DEBT_MD = 'conductor/debt/code.md';
