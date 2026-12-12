import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { ArchChecker } from 'dmg-core/arch';
import { Monorepo } from 'dmg-core/testing';
import { OpenSchoolArch } from './domain-arch';

const ROOT = join(import.meta.dir, '..');

// Мини-монорепо с раскладкой проекта (`workspaces` и `gen` — из репо): по
// нарушению на правило единиц выноса и раннеров. Строки прочих ID (файлы и
// манифесты модулей `AppDef`, которых в фикстуре нет) — не предмет теста.
// Описание фронта `platform/ui` и сборка — единицы слоёв; раннеры — бот и
// утилита автора `authoring/tool` (CLI-процесс, D-OS-7).
describe('OpenSchoolArch на мини-монорепо проекта: единицы выноса', () => {
  const RULES = /^ARC-(08|1[456]):/;
  let mono: Monorepo;
  let app: ArchApp;
  let lines: string[];

  const only = (id: string) => lines.filter((l) => l.startsWith(`${id}:`));

  beforeAll(async () => {
    const { workspaces } = await Bun.file(join(ROOT, 'package.json')).json();
    const gen = await Bun.file(join(ROOT, '.dmg/config.json')).text();
    mono = Monorepo.create();
    mono
      .root({ name: 'open-school', workspaces })
      .file('.dmg/config.json', gen)
      .file('docs/roadmap/debt/code.md', '# Долг кода\n')
      .unit('platform/kernel', {
        name: '@o-scl/kernel',
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/domain', {
        name: '@o-scl/domain',
        dependencies: ['@o-scl/kernel'],
        exports: {
          '.': './src/index.ts',
          './*/contract': './src/*/contract.ts',
          './*': './src/*/index.ts',
        },
      })
      .unit('backend/wish', {
        name: '@o-scl/be-wish',
        dependencies: ['@o-scl/domain'],
        exports: { '.': './src/index.ts' },
      })
      .unit('runners/assembly', {
        name: '@o-scl/assembly',
        dependencies: ['@o-scl/be-wish', '@o-scl/kernel'],
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/ui', {
        name: '@o-scl/ui',
        exports: { '.': './src/index.ts' },
      })
      .unit('runners/bot', {
        name: '@o-scl/bot',
        dependencies: ['@o-scl/assembly', '@o-scl/ui'],
        devDependencies: ['@o-scl/be-wish'],
        exports: {},
      })
      .unit('authoring/tool', { name: '@o-scl/tool' })
      .unit('frontend/app', { name: '@o-scl/fe-app' })
      .write('platform/kernel/src/index.ts')
      .write('platform/domain/src/index.ts')
      .write('platform/domain/src/wish/index.ts')
      .write('platform/domain/src/wish/wish/wish.ar.ts')
      .write('backend/wish/src/index.ts')
      .write('platform/ui/src/index.ts')
      .write('runners/assembly/src/index.ts', '@o-scl/be-wish')
      .write('runners/bot/tests/helper.ts', '@o-scl/be-wish')
      .write('runners/bot/src/ui/g.graph.ts', '@o-scl/assembly', '@o-scl/ui')
      .write('scripts/open-school.graph.ts', '../runners/bot/src/ui/g.graph')
      .install();
    app = await OpenSchoolArch.at(mono.proj);
    lines = ArchChecker.of(app)
      .report()
      .filter((line) => RULES.test(line));
  });

  afterAll(() => {
    mono.dispose();
  });

  it('раннеры — единицы workspaces под runners/ и authoring/, сборка и описание — слои', () => {
    expect([...app.runners].sort()).toEqual([
      join(mono.proj, 'authoring/tool'),
      join(mono.proj, 'runners/bot'),
    ]);
  });

  it('ARC-16: вход графа доходит до реализации через вход сборки, но не через описание @o-scl/ui', () => {
    expect(only('ARC-16')).toEqual([
      'ARC-16: вход графа scripts/open-school.graph.ts доходит до реализации: runners/assembly/src/index.ts импортирует backend wish: @o-scl/be-wish',
    ]);
  });

  it('ARC-08: тест раннера бота (вне src) импортирует реализацию — раннер проверяется целиком', () => {
    const found = only('ARC-08');
    expect(found).toHaveLength(1);
    expect(found[0]).toStartWith('ARC-08: runners/bot/tests/helper.ts');
  });
});

// Единица `workspaces` вне каталогов слоёв и вне `runners/`, `authoring/` —
// у неё нет оси: проверки не знали бы, что ей можно (D-OS-7).
describe('OpenSchoolArch: единица без оси', () => {
  let mono: Monorepo;

  beforeAll(async () => {
    const { workspaces } = await Bun.file(join(ROOT, 'package.json')).json();
    const gen = await Bun.file(join(ROOT, '.dmg/config.json')).text();
    mono = Monorepo.create();
    mono
      .root({ name: 'open-school', workspaces })
      .file('.dmg/config.json', gen)
      .unit('platform/kernel', {
        name: '@o-scl/kernel',
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/zz', {
        name: '@o-scl/zz',
        exports: { '.': './src/index.ts' },
      })
      .write('platform/kernel/src/index.ts')
      .write('platform/zz/src/index.ts');
  });

  afterAll(() => {
    mono.dispose();
  });

  it('единица platform/zz вне слоёв и раннеров — отказ «единица … без оси»', async () => {
    await expect(OpenSchoolArch.at(mono.proj)).rejects.toThrow(
      'единица platform/zz без оси',
    );
  });
});
