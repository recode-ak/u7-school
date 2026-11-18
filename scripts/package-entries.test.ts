import { describe, expect, it } from 'bun:test';
import { PackageEntries } from './package-entries';

const file = (path: string, text: string) => ({ path, text });

// Входы — как `exports` в package.json пакета (D-UI-1 пакета `dmg-ui`).
const DMG_UI = PackageEntries.fromExports('dmg-ui', 'D-UI-1', {
  '.': './packages/core/src/index.ts',
  './chat-ui': './packages/chat-ui/src/index.ts',
  './tg-bot/testing': './packages/tg-bot/testing/index.ts',
});

describe('PackageEntries: импорт пакета только по входам (D-UI-1)', () => {
  it('входы пакета — без нарушений', () => {
    const files = [
      file(
        'runners/u7-bot/src/a.ts',
        "import { ScreenDef } from 'dmg-ui';\nimport { ChatUi } from 'dmg-ui/chat-ui';\nexport { X } from 'dmg-ui/tg-bot/testing';",
      ),
    ];
    expect(DMG_UI.check(files)).toEqual([]);
  });

  it('путь в файлы пакета мимо входа — нарушение', () => {
    const files = [
      file(
        'runners/u7-bot/src/a.ts',
        "import { Runtime } from 'dmg-ui/packages/core/src/runtime';",
      ),
    ];
    expect(DMG_UI.check(files)).toEqual([
      "D-UI-1: runners/u7-bot/src/a.ts:1: dmg-ui — только по входам пакета (import 'dmg-ui/packages/core/src/runtime')",
    ]);
  });

  it('неизвестный подпуть и путь через node_modules — нарушения', () => {
    const files = [
      file(
        'runners/u7-bot/tests/b.test.ts',
        "import { A } from 'dmg-ui/chat';\n\nconst m = await import('../../../node_modules/dmg-ui/packages/chat-ui/src/index');",
      ),
    ];
    expect(DMG_UI.check(files)).toEqual([
      "D-UI-1: runners/u7-bot/tests/b.test.ts:1: dmg-ui — только по входам пакета (import 'dmg-ui/chat')",
      "D-UI-1: runners/u7-bot/tests/b.test.ts:3: dmg-ui — только по входам пакета (import '../../../node_modules/dmg-ui/packages/chat-ui/src/index')",
    ]);
  });

  it('import type, реэкспорт всего и импорт ради побочного эффекта — по входу без нарушений, мимо входа — нарушение', () => {
    const files = [
      file(
        'runners/u7-bot/src/c.ts',
        "import type { A } from 'dmg-ui/chat-ui';\nexport * from 'dmg-ui';\nimport 'dmg-ui/tg-bot/testing';\nimport type { B } from 'dmg-ui/';",
      ),
    ];
    expect(DMG_UI.check(files)).toEqual([
      "D-UI-1: runners/u7-bot/src/c.ts:4: dmg-ui — только по входам пакета (import 'dmg-ui/')",
    ]);
  });

  it('вход-шаблон в exports — отказ', () => {
    expect(() =>
      PackageEntries.fromExports('x', 'R', { './*': './src/*.ts' }),
    ).toThrow('x: вход-шаблон в exports не поддержан');
  });

  it('пакет с похожим именем не считается', () => {
    const files = [
      file('runners/u7-bot/src/a.ts', "import { B } from 'dmg-ui-extra/x';"),
    ];
    expect(DMG_UI.check(files)).toEqual([]);
  });

  it('входы — из package.json установленного пакета', async () => {
    const entries = await PackageEntries.installed('dmg-ui', 'D-UI-1');
    expect(entries.check([file('a.ts', "import 'dmg-ui/server';")])).toEqual(
      [],
    );
  });
});
