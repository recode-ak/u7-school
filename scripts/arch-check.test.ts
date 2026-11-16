import { describe, expect, it } from 'bun:test';
import { OpenSchoolAppDef } from '@u7-scl/domain';
import { type ArchApp, reportArchCheck } from 'dmg-core/arch';
import { ARCH_APPS, assemblyPackages, runDomainCheck } from './arch-check';
import { domainGraphOf } from './domain-check';

function run(apps: readonly ArchApp[]) {
  const lines: string[] = [];
  const code = reportArchCheck(apps, (line) => lines.push(line));
  return { code, lines };
}

describe('arch:check', () => {
  it('зарегистрированные приложения — без нарушений', () => {
    const { code, lines } = run(ARCH_APPS);
    expect(code).toBe(0);
    expect(lines).toContain('arch:check example: нарушений — 0');
    expect(lines).toContain('arch:check open-school: нарушений — 0');
    expect(lines.at(-1)).toBe('arch:check: нарушений нет');
  });

  it('конфиг проверок берёт приложение из входа графа, вход для других — contract (D-45, D-97)', () => {
    expect(ARCH_APPS.map((a) => a.def.name)).toEqual([
      'example',
      'open-school',
    ]);
    expect(ARCH_APPS[1]).toMatchObject({
      def: OpenSchoolAppDef,
      entry: 'contract',
    });
  });
});

describe('assemblyPackages: ARC-06 (D-53)', () => {
  it('пакеты корня сборки и всех раннеров', async () => {
    expect(await assemblyPackages('.')).toEqual(['@u7-scl/app', '@u7-scl/bot']);
  });
});

describe('arch:check domain', () => {
  it('граф dependsOn домена — из AppDef, внешних модулей нет', () => {
    expect(domainGraphOf(OpenSchoolAppDef.modules)).toEqual({
      user: [],
      course: ['user'],
      questionnaire: ['user'],
      stream: ['user', 'course'],
      wish: ['user', 'course', 'questionnaire', 'stream'],
      'peer-review': ['user', 'stream'],
      dossier: [],
    });
    expect(OpenSchoolAppDef.modules.filter((m) => m.external)).toEqual([]);
  });

  it('репозиторий — без нарушений домена и долга', async () => {
    expect(await runDomainCheck()).toEqual([]);
  });
});
