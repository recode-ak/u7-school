/**
 * Приёмка генераторов на раскладке проекта (`dmg-core.json`, `gen`): срез
 * module → aggregate → uc → er → job → dcs → dqs создаётся командой
 * `bun run gen` в настоящих каталогах репозитория (иначе не разрешаются
 * `@u7-scl/domain` и `dmg-core`) и проходит biome, tsc, bun test и
 * arch:check без ручных правок. Каталоги среза удаляются в конце.
 *
 * Сами генераторы и их тесты — в пакете (`dmg-core/src/gen`); здесь — только
 * проверка, что настройки проекта дают рабочий код.
 *
 * Имя без `.test`: корневой `bun test` файл не находит, запуск — отдельным
 * шагом `bun run gen:e2e` в `check`. Срез живёт в каталогах репозитория,
 * и параллельный `bun test` подхватывал его файлы, удалённые в `afterAll`
 * (плавающий `ENOENT reading …/genprobe/…test.ts`).
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AppDef } from 'dmg-core';
import { type ArchApp, ArchChecker } from 'dmg-core/arch';
import { GenLayout } from 'dmg-core/gen';
import { DomainArch } from './domain-arch';

const REPO = join(import.meta.dir, '..');
const MODULE = 'genprobe';
const { domain: DOMAIN, app: APP_SRC } = (await GenLayout.read(REPO)).module(
  MODULE,
);
// Пакет модуля прикладного слоя — каталог над `src`.
const APP = join(APP_SRC, '..');
// `gen module` дописывает Def среза в `AppDef` (`gen.appDef` в `dmg-core.json`).
const APP_DEF = join(REPO, 'domain/src/u7-school.app.ts');
const PROBE_DEF = 'GenprobeModuleDef';

/** Убирает срез: каталоги и строки Def среза в `AppDef` (и после упавшего прогона). */
const cleanup = () => {
  rmSync(DOMAIN, { recursive: true, force: true });
  rmSync(APP, { recursive: true, force: true });
  const text = readFileSync(APP_DEF, 'utf8');
  const kept = text
    .split('\n')
    .filter((line) => !line.includes(PROBE_DEF))
    .join('\n');
  if (kept !== text) writeFileSync(APP_DEF, kept);
};

async function sh(cmd: string[]): Promise<{ code: number; text: string }> {
  const proc = Bun.spawn(cmd, { cwd: REPO, stdout: 'pipe', stderr: 'pipe' });
  const [out, err] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { code: await proc.exited, text: out + err };
}

beforeAll(async () => {
  cleanup();
  const steps = [
    ['module', MODULE],
    ['aggregate', `${MODULE}.student`],
    // Создание публикует `created` (MAN-06), операция — над существующим.
    ['uc', `${MODULE}.student`, 'create-student'],
    ['uc', `${MODULE}.student`, 'complete-student'],
    ['er', `${MODULE}.student`, 'react-student'],
    ['job', `${MODULE}.student`, 'sweep-students'],
    ['dcs', MODULE, 'progress'],
    ['dqs', MODULE, 'navigation'],
  ];
  for (const step of steps) {
    const res = await sh(['bun', 'run', 'gen', ...step, '--write']);
    if (res.code !== 0) throw new Error(`gen ${step.join(' ')}: ${res.text}`);
  }
}, 60_000);
afterAll(cleanup);

test('biome чист', async () => {
  const res = await sh(['bunx', 'biome', 'check', DOMAIN, APP]);
  expect(res).toMatchObject({
    code: 0,
    text: expect.stringContaining('No fixes'),
  });
}, 60_000);

test('tsc чист', async () => {
  const res = await sh(['bunx', 'tsc', '--noEmit']);
  expect(res).toEqual({ code: 0, text: '' });
}, 300_000);

test('тесты заготовок зелёные', async () => {
  const res = await sh(['bun', 'test', DOMAIN, APP]);
  expect(res).toMatchObject({
    code: 0,
    text: expect.stringContaining(' 0 fail'),
  });
}, 120_000);

test('arch:check без нарушений (раскладка приложения домена)', async () => {
  const domain = await import(`@u7-scl/domain/${MODULE}`);
  // `U7SchoolAppDef` загружен до `gen` и срез не видит — своё приложение.
  const app: ArchApp = {
    ...DomainArch,
    def: AppDef.define({
      name: MODULE,
      label: 'Проба генератора',
      description: 'Срез genprobe для приёмки генератора.',
      modules: [domain.GenprobeModuleDef],
    }),
    // Вход заготовки — index (D-45).
    entry: 'index',
  };
  expect(
    ArchChecker.of(app)
      .check()
      .map((v) => v.format()),
  ).toEqual([]);
});

test('gen module дописал модуль в AppDef приложения', async () => {
  const text = await Bun.file(join(REPO, 'domain/src/u7-school.app.ts')).text();
  expect(text).toContain('    GenprobeModuleDef,');
  expect(text).toContain(
    "import { GenprobeModuleDef } from './genprobe/contract';",
  );
});
