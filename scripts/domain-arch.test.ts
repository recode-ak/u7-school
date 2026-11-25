import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { ArchChecker } from 'dmg-core/arch';
import { Monorepo } from 'dmg-core/testing';
import { DomainArch, OpenSchoolArch } from './domain-arch';

const ROOT = join(import.meta.dir, '..');

describe('DomainArch.layout', () => {
  it('каталоги слоёв — из gen dmg-core.json', () => {
    expect(DomainArch.layout).toEqual({
      kernel: join(ROOT, 'platform/kernel/src'),
      domain: join(ROOT, 'platform/domain/src/{m}'),
      backend: join(ROOT, 'backend/{m}/src'),
      assembly: join(ROOT, 'runners/assembly/src'),
    });
  });
});

// Мини-монорепо с раскладкой проекта (`workspaces` и `gen` — из репо): по
// нарушению на правило единиц выноса и раннеров. Строки прочих ID (файлы и
// манифесты модулей `AppDef`, которых в фикстуре нет) — не предмет теста.
describe('OpenSchoolArch на мини-монорепо проекта: единицы выноса', () => {
  const RULES = /^ARC-(08|1[456]):/;
  let mono: Monorepo;
  let lines: string[];

  const only = (id: string) => lines.filter((l) => l.startsWith(`${id}:`));

  beforeAll(async () => {
    const { workspaces } = await Bun.file(join(ROOT, 'package.json')).json();
    const gen = await Bun.file(join(ROOT, 'dmg-core.json')).text();
    mono = Monorepo.create();
    mono
      .root({ name: 'u7-school', workspaces })
      .file('dmg-core.json', gen)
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
        exports: {
          '.': './src/index.ts',
          './school': './src/school/index.ts',
        },
      })
      .unit('runners/u7-bot', {
        name: '@u7-scl/bot',
        dependencies: ['@u7-scl/assembly'],
        devDependencies: ['@u7-scl/be-wish'],
        exports: {},
      })
      .unit('ui/open-school', { name: '@u7-scl/ui' })
      .write('platform/kernel/src/index.ts')
      .write('platform/domain/src/index.ts')
      .write('platform/domain/src/wish/index.ts')
      .write('platform/domain/src/wish/wish/wish.ar.ts')
      .write('backend/wish/src/index.ts')
      .write('runners/assembly/src/school/index.ts')
      .write('ui/open-school/src/index.ts')
      .write('backend/wish/src/a.ts', '@u7-scl/kernel')
      .write('backend/wish/src/b.ts', '@u7-scl/domain/wish/wish/wish.ar')
      .write('runners/assembly/src/index.ts', '@u7-scl/be-wish')
      .write('runners/u7-bot/tests/helper.ts', '@u7-scl/be-wish')
      .write(
        'runners/u7-bot/src/ui/bot/g.graph.ts',
        '@u7-scl/assembly',
        '@u7-scl/assembly/school',
      )
      .write(
        'scripts/open-school.graph.ts',
        '../runners/u7-bot/src/ui/bot/g.graph',
      )
      .install();
    lines = ArchChecker.of(await OpenSchoolArch.at(mono.proj))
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

  it('ARC-16: вход графа доходит до реализации через вход сборки, но не через мост @u7-scl/assembly/school', () => {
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
