import { describe, expect, it } from 'bun:test';
import { OpenSchoolAppDef } from '@u7-scl/domain';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { type ArchApp, reportArchCheck } from 'dmg-core/arch';
import { UiAppDef } from 'dmg-ui';
import { UiGraphProvider } from 'dmg-ui/graph';
import { OpenSchoolBotGraph } from '../runners/u7-bot/src/ui/bot/open-school-bot.graph';
import { OpenSchoolBotUiAppDef as app } from '../runners/u7-bot/src/ui/bot/open-school-bot.ui-app';
import { ARCH_APPS, assemblyPackages, runDomainCheck } from './arch-check';
import { DomainArch } from './domain-arch';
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
    expect(await assemblyPackages('.')).toEqual([
      '@u7-scl/assembly',
      '@u7-scl/bot',
    ]);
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

// Сцены на подложенном нарушении: проверяется
// подключение правил `UI`, `CH`, `TG` к `arch:check`, а не сами правила.
describe('arch:check open-school: правила UI на подложенном нарушении', () => {
  it('точек входа нет — CH-02 и TG-05, код 1', () => {
    const { code, lines } = run([
      {
        ...DomainArch,
        providers: OpenSchoolBotGraph.providers({ entryPoints: [] }),
      },
    ]);

    expect(code).toBe(1);
    expect(lines).toContain(
      'CH-02: вход start приложения openSchoolBot: нет точки входа',
    );
    expect(lines).toContain(
      'TG-05: приложение openSchoolBot: нет точки входа для /start',
    );
  });

  it('приложение без сторис — вход ведёт мимо его сторис, UI-05, код 1', () => {
    const empty = UiAppDef.define({
      name: app.name,
      label: app.label,
      description: app.description,
      set: app.set,
      channel: app.channel,
      stories: [],
      entries: app.entries,
    });

    const { code, lines } = run([
      {
        ...DomainArch,
        providers: [
          new UiGraphProvider({ set: OpenSchoolUiSetDef, apps: [empty] }),
        ],
      },
    ]);

    expect(code).toBe(1);
    expect(lines).toContain(
      'UI-05: приложение openSchoolBot: вход ведёт на openSchoolUi/school/schoolHub, которого нет в его сторис',
    );
  });
});
