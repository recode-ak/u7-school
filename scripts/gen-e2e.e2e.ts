/**
 * Приёмка генераторов на раскладке проекта (`gen` `dmg-core.json`): срез
 * module → aggregate → uc → er → job → dcs → dqs создаётся во временной копии
 * проекта и проходит biome, tsc, bun test и arch:check без ручных правок.
 *
 * Копия — конфиги корня (`package.json`, `tsconfig.json`, `biome.json`,
 * `dmg-core.json`), `platform/*`, `backend/*` и `package.json` сборки;
 * `node_modules` — ссылки, как после `bun install`: внешние пакеты — на
 * установку репо, `@u7-scl/*` — на каталоги копии, пакет среза — после
 * `gen module`. Рабочее дерево не меняется.
 *
 * Имя без `.test`: корневой `bun test` файл не находит, запуск — отдельным
 * шагом `bun run gen:e2e` в `check` (прогон долгий: tsc всей копии).
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { Glob } from 'bun';
import { ArchChecker } from 'dmg-core/arch';
import { TempDir } from 'dmg-core/testing';
import { OpenSchoolArch } from './domain-arch';

const REPO = join(import.meta.dir, '..');
const MODULE = 'genprobe';
const DOMAIN = `platform/domain/src/${MODULE}`;
const PACKAGE = `backend/${MODULE}`;
const APP_DEF = 'platform/domain/src/open-school.app.ts';
/** Каталоги пакетов, которые копируются целиком: платформа и реализации. */
const COPIED = ['platform/*', 'backend/*'];
/** Внешние пакеты кода и тестов среза — ссылки на установку репо. */
const VENDORS = [
  'dmg-core',
  'valibot',
  '@valibot/to-json-schema',
  '@types/bun',
  '@types/node',
];
const BIOME = join(REPO, 'node_modules/.bin/biome');
const TSC = join(REPO, 'node_modules/.bin/tsc');

let tmp: TempDir;
let project: string;

async function sh(cmd: string[]): Promise<{ code: number; text: string }> {
  const proc = Bun.spawn(cmd, { cwd: project, stdout: 'pipe', stderr: 'pipe' });
  const [out, err] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { code: await proc.exited, text: out + err };
}

/** Копия проекта: конфиги, платформа, манифест сборки, места `ArchApp` и ссылки. */
function copyProject(): void {
  for (const file of [
    'package.json',
    'tsconfig.json',
    'dmg-core.json',
    'conductor/debt/code.md',
  ]) {
    mkdirSync(dirname(join(project, file)), { recursive: true });
    cpSync(join(REPO, file), join(project, file));
  }
  // vcs biome — по git репо; в копии git нет
  const biome = JSON.parse(readFileSync(join(REPO, 'biome.json'), 'utf8'));
  biome.vcs = undefined;
  writeFileSync(join(project, 'biome.json'), JSON.stringify(biome));
  const units = COPIED.flatMap((p) => [
    ...new Glob(`${p}/package.json`).scanSync(REPO),
  ]).map(dirname);
  for (const dir of units) {
    cpSync(join(REPO, dir), join(project, dir), {
      recursive: true,
      filter: (src) => !src.includes('/node_modules'),
    });
  }
  units.push('runners/assembly');
  mkdirSync(join(project, 'runners/assembly/src'), { recursive: true });
  cpSync(
    join(REPO, 'runners/assembly/package.json'),
    join(project, 'runners/assembly/package.json'),
  );
  // Места `OpenSchoolArch`: раннеры и вход графа (без поставщиков UI — пустой файл)
  for (const dir of ['runners/u7-bot', 'ui/open-school/src', 'scripts']) {
    mkdirSync(join(project, dir), { recursive: true });
  }
  writeFileSync(join(project, 'scripts/open-school.graph.ts'), 'export {};\n');
  const modules = join(project, 'node_modules');
  mkdirSync(join(modules, '@u7-scl'), { recursive: true });
  mkdirSync(join(modules, '@types'), { recursive: true });
  mkdirSync(join(modules, '@valibot'), { recursive: true });
  for (const dep of VENDORS) {
    symlinkSync(
      dirname(Bun.resolveSync(`${dep}/package.json`, REPO)),
      join(modules, dep),
    );
  }
  for (const dir of units) {
    const { name } = JSON.parse(
      readFileSync(join(project, dir, 'package.json'), 'utf8'),
    );
    symlinkSync(join(project, dir), join(modules, name));
  }
}

beforeAll(async () => {
  tmp = TempDir.create('u7-gen-e2e-');
  project = tmp.path;
  copyProject();
  const cli = join(project, 'node_modules/dmg-core/src/cli/main.ts');
  const steps = [
    ['module', MODULE],
    ['aggregate', `${MODULE}.probe`],
    // Агрегат с именем, которого нет в домене (код ошибки уникален, ERR-04); создание публикует `created` (MAN-06).
    ['uc', `${MODULE}.probe`, 'create-probe'],
    ['uc', `${MODULE}.probe`, 'complete-probe'],
    ['er', `${MODULE}.probe`, 'react-probe'],
    ['job', `${MODULE}.probe`, 'sweep-probes'],
    ['dcs', MODULE, 'progress'],
    ['dqs', MODULE, 'navigation'],
  ];
  for (const step of steps) {
    const res = await sh(['bun', cli, 'gen', ...step, '--write']);
    if (res.code !== 0) throw new Error(`gen ${step.join(' ')}: ${res.text}`);
  }
  // Как после `bun install`: пакет среза — ссылка в node_modules.
  symlinkSync(
    join(project, PACKAGE),
    join(project, 'node_modules/@u7-scl/be-genprobe'),
  );
}, 60_000);
afterAll(() => tmp.dispose());

test('biome чист', async () => {
  const res = await sh([BIOME, 'check', DOMAIN, PACKAGE]);
  expect(res).toMatchObject({
    code: 0,
    text: expect.stringContaining('No fixes'),
  });
}, 60_000);

test('tsc чист', async () => {
  const res = await sh([TSC, '--noEmit']);
  expect(res).toEqual({ code: 0, text: '' });
}, 300_000);

test('тесты заготовок зелёные', async () => {
  const res = await sh(['bun', 'test', DOMAIN, PACKAGE]);
  expect(res).toMatchObject({
    code: 0,
    text: expect.stringContaining(' 0 fail'),
  });
}, 120_000);

test('arch:check без нарушений (слои, единицы выноса)', async () => {
  // `AppDef` копии — после `gen module`, со срезом; поставщики UI — в раннере, его в копии нет.
  const { OpenSchoolAppDef } = await import(join(project, APP_DEF));
  const app = {
    ...(await OpenSchoolArch.at(project)),
    def: OpenSchoolAppDef,
    providers: [],
  };
  expect(
    ArchChecker.of(app)
      .check()
      .map((v) => v.format()),
  ).toEqual([]);
});

test('gen module: Def — в AppDef, пакет среза — в зависимостях сборки', async () => {
  const text = readFileSync(join(project, APP_DEF), 'utf8');
  expect(text).toContain('    GenprobeModuleDef,');
  expect(text).toContain(
    "import { GenprobeModuleDef } from './genprobe/contract';",
  );
  const assembly = JSON.parse(
    readFileSync(join(project, 'runners/assembly/package.json'), 'utf8'),
  );
  expect(assembly.dependencies['@u7-scl/be-genprobe']).toBe('workspace:*');
});
