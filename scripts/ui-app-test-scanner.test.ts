import { describe, expect, it } from 'bun:test';
import { UiAppTestScanner } from './ui-app-test-scanner';

// TST-09: тест рядом с `*.ui-app.ts` не читает Def как данные (состав и схема).
// Файлы в памяти; тест фиксирует `path:line` и ID, формулировку — нет.

const file = (path: string, text: string) => ({ path, text });

const TEST = 'runners/u7-bot/src/ui/open-school-bot.ui-app.test.ts';

const scan = (...files: { path: string; text: string }[]) =>
  new UiAppTestScanner().check(files);

const at = (lines: readonly string[], path: string, line: number) =>
  lines.filter((entry) => entry.includes(`${path}:${line}: `));

describe('UiAppTestScanner: нарушения', () => {
  it('каждая форма признака — нарушение TST-09 на своей строке', () => {
    const forms = [
      'expect(OpenSchoolBotUiAppDef.entries.study).toBeDefined();',
      'expect(Object.keys(ExploreSchoolStoryDef.outcomes)).toEqual([]);',
      'const a = SchoolHubScreenDef.actions;',
      'const s = OpenSchoolUiSetDef.screens.map((x) => x);',
      'const s = OpenSchoolUiSetDef.stories;',
      'const n = OpenSchoolUiSetDef.notifications;',
      'const m = OpenSchoolUiSetDef.modules;',
      'const p = SchoolHubScreenDef.params;',
      'const l = SchoolHubScreenDef.leads;',
      'const h = ExploreSchoolStoryDef.normalize().hint;',
      'const v = Object.values(SchoolHubScreenDef.actions);',
      'const e = Object.entries(OpenSchoolUiSetDef.screens);',
      'const k = Object.keys(OpenSchoolBotUiAppDef);',
      'const id = ids.screen(SchoolHubScreenDef);',
      'const id = ids.story(ExploreSchoolStoryDef);',
      'const id = ids.notification(SomeNotificationDef);',
    ];
    const lines = scan(file(TEST, forms.join('\n')));

    forms.forEach((_, i) => {
      const found = at(lines, TEST, i + 1);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('TST-09');
    });
    expect(lines).toHaveLength(forms.length);
  });
});

describe('UiAppTestScanner: без нарушений', () => {
  it('Def.at(…) — адрес для сценария', () => {
    const text = [
      'expect(entry.address).toEqual(StudyHubScreenDef.at({}));',
      'const a = SchoolHubScreenDef.at({ id: 1 });',
    ].join('\n');

    expect(scan(file(TEST, text))).toEqual([]);
  });

  it('файл не *.ui-app.test.ts — не проверяется', () => {
    const text = 'const a = Object.keys(ExploreSchoolStoryDef.outcomes);';

    expect(
      scan(
        file('runners/u7-bot/src/core/ui-app.test.ts', text),
        file('runners/u7-bot/src/core/create-ui-app.test.ts', text),
        file('runners/u7-bot/src/ui/open-school-bot.ui-app.ts', text),
        file('runners/u7-bot/src/legacy-ui/bot/ui-app.test.ts', text),
        file('runners/u7-bot/src/bridge/bridge.const.test.ts', text),
      ),
    ).toEqual([]);
  });
});
