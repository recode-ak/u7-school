import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import type { ArchApp } from 'dmg-core/arch';
import { ArchChecker } from 'dmg-core/arch';
import { Monorepo } from 'dmg-core/testing';
import { DomainArch, OpenSchoolArch } from './domain-arch';

const ROOT = join(import.meta.dir, '..');

describe('DomainArch.layout', () => {
  it('каталоги слоёв — из gen .dmg/config.json', () => {
    expect(DomainArch.layout).toEqual({
      kernel: join(ROOT, 'platform/kernel/src'),
      domain: join(ROOT, 'platform/domain/src/{m}'),
      backend: join(ROOT, 'backend/{m}/src'),
      assembly: join(ROOT, 'runners/assembly/src'),
    });
  });
});

// Места слоёв поставщиков графа (`layers()`, D-107 `dmg-core`) — секция
// `layers` `.dmg/config.json` проекта, а не имя слоя.
describe('DomainArch.layers', () => {
  it('каталоги слоёв фронта — из layers .dmg/config.json', () => {
    expect(DomainArch.layers).toEqual({
      ui: [join(ROOT, 'platform/ui/src')],
      'fe-app': [join(ROOT, 'frontend/app/src')],
      'fe-logic': [join(ROOT, 'frontend/{m}/logic/src')],
      'fe-chat': [join(ROOT, 'frontend/{m}/chat/src')],
      'chat-kit': [join(ROOT, 'frontend/chat-kit/src')],
    });
  });
});

// Слой поставщика графа без места в `layers` конфига — строка `ARC-13` отчёта
// `ArchChecker`, а не отказ `OpenSchoolArch`.
describe('OpenSchoolArch: слой поставщика без места в конфиге', () => {
  let mono: Monorepo;

  beforeAll(async () => {
    const { workspaces } = await Bun.file(join(ROOT, 'package.json')).json();
    const config = await Bun.file(join(ROOT, '.dmg/config.json')).json();
    delete config.layers['chat-kit'];
    mono = Monorepo.create();
    mono
      .root({ name: 'u7-school', workspaces })
      .file('.dmg/config.json', JSON.stringify(config))
      .file('conductor/debt/code.md', '# Долг кода\n')
      .unit('platform/kernel', {
        name: '@u7-scl/kernel',
        exports: { '.': './src/index.ts' },
      })
      .unit('frontend/app', { name: '@u7-scl/fe-app' })
      .write('platform/kernel/src/index.ts')
      .write('scripts/open-school.graph.ts')
      .install();
  });

  afterAll(() => {
    mono.dispose();
  });

  it('ARC-13: слой chat-kit убран из layers конфига — нарушение про этот слой', async () => {
    const app = await OpenSchoolArch.at(mono.proj);
    const lines = ArchChecker.of(app)
      .report()
      .filter(
        (line) => line.startsWith('ARC-13:') && line.includes('chat-kit'),
      );
    expect(lines).toHaveLength(1);
  });
});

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
      .root({ name: 'u7-school', workspaces })
      .file('.dmg/config.json', gen)
      .file('conductor/debt/code.md', '# Долг кода\n')
      .unit('platform/kernel', {
        name: '@u7-scl/kernel',
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/domain', {
        name: '@u7-scl/domain',
        dependencies: ['@u7-scl/kernel'],
        exports: {
          '.': './src/index.ts',
          './*/contract': './src/*/contract.ts',
          './*': './src/*/index.ts',
        },
      })
      .unit('backend/wish', {
        name: '@u7-scl/be-wish',
        dependencies: ['@u7-scl/domain'],
        exports: { '.': './src/index.ts' },
      })
      .unit('runners/assembly', {
        name: '@u7-scl/assembly',
        dependencies: ['@u7-scl/be-wish', '@u7-scl/kernel'],
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/ui', {
        name: '@u7-scl/ui',
        exports: { '.': './src/index.ts' },
      })
      .unit('runners/u7-bot', {
        name: '@u7-scl/bot',
        dependencies: ['@u7-scl/assembly', '@u7-scl/ui'],
        devDependencies: ['@u7-scl/be-wish'],
        exports: {},
      })
      .unit('authoring/tool', { name: '@u7-scl/tool' })
      .unit('frontend/app', { name: '@u7-scl/fe-app' })
      .write('platform/kernel/src/index.ts')
      .write('platform/domain/src/index.ts')
      .write('platform/domain/src/wish/index.ts')
      .write('platform/domain/src/wish/wish/wish.ar.ts')
      .write('backend/wish/src/index.ts')
      .write('platform/ui/src/index.ts')
      .write('backend/wish/src/a.ts', '@u7-scl/kernel')
      .write('backend/wish/src/b.ts', '@u7-scl/domain/wish/wish/wish.ar')
      .write('runners/assembly/src/index.ts', '@u7-scl/be-wish')
      .write('runners/u7-bot/tests/helper.ts', '@u7-scl/be-wish')
      .write(
        'runners/u7-bot/src/ui/g.graph.ts',
        '@u7-scl/assembly',
        '@u7-scl/ui',
      )
      .write('scripts/open-school.graph.ts', '../runners/u7-bot/src/ui/g.graph')
      .install();
    app = await OpenSchoolArch.at(mono.proj);
    lines = ArchChecker.of(app)
      .report()
      .filter((line) => RULES.test(line));
  });

  afterAll(() => {
    mono.dispose();
  });

  it('ARC-14: реализация импортирует пакет, которого нет в её package.json', () => {
    expect(lines).toContain(
      'ARC-14: backend/wish/src/a.ts (@u7-scl/be-wish) импортирует @u7-scl/kernel — нет в package.json единицы: @u7-scl/kernel',
    );
  });

  it('ARC-15: подпуть домена мимо exports — одна строка', () => {
    const found = only('ARC-15');
    expect(found).toHaveLength(1);
    expect(found[0]).toStartWith(
      'ARC-15: backend/wish/src/b.ts (@u7-scl/be-wish) импортирует @u7-scl/domain мимо exports',
    );
  });

  it('раннеры — единицы workspaces под runners/ и authoring/, сборка и описание — слои', () => {
    expect([...app.runners].sort()).toEqual([
      join(mono.proj, 'authoring/tool'),
      join(mono.proj, 'runners/u7-bot'),
    ]);
  });

  it('ARC-16: вход графа доходит до реализации через вход сборки, но не через описание @u7-scl/ui', () => {
    expect(only('ARC-16')).toEqual([
      'ARC-16: вход графа scripts/open-school.graph.ts доходит до реализации: runners/assembly/src/index.ts импортирует backend wish: @u7-scl/be-wish',
    ]);
  });

  it('ARC-08: тест раннера бота (вне src) импортирует реализацию — раннер проверяется целиком', () => {
    const found = only('ARC-08');
    expect(found).toHaveLength(1);
    expect(found[0]).toStartWith('ARC-08: runners/u7-bot/tests/helper.ts');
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
      .root({ name: 'u7-school', workspaces })
      .file('.dmg/config.json', gen)
      .unit('platform/kernel', {
        name: '@u7-scl/kernel',
        exports: { '.': './src/index.ts' },
      })
      .unit('platform/zz', {
        name: '@u7-scl/zz',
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
