import { describe, expect, it } from 'bun:test';
import { UiCodeScanner } from './ui-code-scanner';

// Проверка кода UI (D-OS-1) на файлах в памяти: пакет набора UI `ui/*/src` —
// белый список импортов, канал `runners/*/src/ui` — запрет прежнего UI
// (`runners/<r>/src/legacy-ui/`, D-OS-5) и выхода относительным путём за свой
// каталог; в обеих зонах — запреты текста. Формулировку «почему»
// тест не фиксирует: строка — `<файл>:<строка>: …`, с ID там, где он задан.

const file = (path: string, text: string) => ({ path, text });

const PKG = 'ui/open-school/src/school/a.ts';
const PKG_TEST = 'ui/open-school/src/school/a.test.ts';
const PKG_KIT = 'ui/open-school/src/school/a.test-kit.ts';
const CHANNEL = 'runners/u7-bot/src/ui/bot/school/a.view.ts';

/** Пакеты раннеров по каталогу (имя из `runners/<r>/package.json`); `wa-bot` — вымышленный. */
const RUNNER_PACKAGES = {
  'runners/u7-bot/': '@u7-scl/bot',
  'runners/wa-bot/': '@u7-scl/wa-bot',
};

const scan = (...files: { path: string; text: string }[]) =>
  new UiCodeScanner(RUNNER_PACKAGES).check(files);

/** Строки нарушений одного места `path:line`. */
const at = (lines: readonly string[], path: string, line: number) =>
  lines.filter((entry) => entry.includes(`${path}:${line}: `));

describe('UiCodeScanner: пакет набора UI — белый список импортов (D-OS-1)', () => {
  const FORBIDDEN = [
    "import { TEST_SCHOOL } from '@u7-scl/assembly';",
    "import { Routes } from '@u7-scl/bot/shared/routes';",
    "import { WishJsonRepo } from '@u7-scl/be-wish';",
    "import { ChatViews } from 'dmg-ui/chat-ui';",
    "import { Bot } from 'grammy';",
    "import { readFileSync } from 'node:fs';",
    "import { X } from '../../../../runners/u7-bot/src/x';",
    "import { RuntimeKit } from 'dmg-ui/testing/fixtures';",
  ];

  it('каждый запрещённый импорт — своя строка с D-OS-1 и спецификатором', () => {
    const lines = scan(file(PKG, FORBIDDEN.join('\n')));

    expect(lines).toHaveLength(FORBIDDEN.length);
    FORBIDDEN.forEach((source, i) => {
      const spec = /from '([^']+)'/.exec(source)?.[1] ?? '';
      const found = at(lines, PKG, i + 1);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('D-OS-1');
      expect(found[0]).toContain(spec);
    });
  });

  it('разрешённые импорты — без нарушений', () => {
    const text = [
      "import { ScreenDef } from 'dmg-ui';",
      "import { ok } from 'dmg-core';",
      "import * as v from 'valibot';",
      "import { OpenSchoolAppDef } from '@u7-scl/domain';",
      "import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';",
      "import type { TimeZoneVo } from '@u7-scl/kernel';",
      "import { SchoolHubScreenDef } from './school-hub.screen';",
      "import { OpenSchoolUiSetDef } from '../open-school-ui.set';",
    ].join('\n');

    expect(scan(file(PKG, text))).toEqual([]);
  });

  it('тестовые входы — только в *.test.ts и *.test-kit.ts', () => {
    const text = [
      "import { expect } from 'bun:test';",
      "import { RuntimeKit } from 'dmg-ui/testing/fixtures';",
      "import { ExamplePreview } from 'dmg-ui/testing';",
      "import { testUuid } from 'dmg-core/testing';",
      "import { X } from '@u7-scl/domain/stream/testing';",
    ].join('\n');

    expect(scan(file(PKG_TEST, text), file(PKG_KIT, text))).toEqual([]);
  });

  it('многострочный import и export from разбираются: номер строки — у спецификатора', () => {
    const text =
      "import {\n  A,\n  B,\n} from '@u7-scl/assembly';\nexport * from 'grammy';";
    const lines = scan(file(PKG, text));

    expect(lines).toHaveLength(2);
    expect(at(lines, PKG, 4)).toEqual([
      expect.stringContaining("'@u7-scl/assembly'"),
    ]);
    expect(at(lines, PKG, 5)).toEqual([expect.stringContaining("'grammy'")]);
  });
});

describe('UiCodeScanner: канал — запрет прежнего UI и выхода за каталог', () => {
  it('прежний UI раннера src/legacy-ui/ — нарушение «прежний UI», и в тесте канала', () => {
    const cases = [
      {
        path: CHANNEL,
        text: "import type { BotSession } from '../../../legacy-ui';",
      },
      {
        path: 'runners/u7-bot/src/ui/bot/school/b.view.ts',
        text: "import type { DialogState } from '../../../legacy-ui/bot/types';",
      },
      {
        path: 'runners/u7-bot/src/ui/bot/a.test.ts',
        text: "import { UiApp } from '../../legacy-ui/ui-app';",
      },
      {
        path: 'runners/u7-bot/src/ui/bot/c.view.ts',
        text: "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';",
      },
      {
        path: 'runners/wa-bot/src/ui/wa/a.view.ts',
        text: "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';",
      },
    ];
    const lines = scan(...cases.map(({ path, text }) => file(path, text)));

    expect(lines).toHaveLength(cases.length);
    for (const { path, text } of cases) {
      const found = at(lines, path, 1);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('D-OS-1');
      expect(found[0]).toContain('не импортирует прежний UI');
      expect(found[0]).toContain(/from '([^']+)'/.exec(text)?.[1] ?? '');
    }
  });

  it('@u7-scl/assembly и dmg-ui/tg-bot — без нарушений', () => {
    const text = [
      "import { U7App } from '@u7-scl/assembly';",
      "import { TELEGRAM_CAPABILITIES } from 'dmg-ui/tg-bot';",
      "import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';",
    ].join('\n');

    expect(scan(file(CHANNEL, text))).toEqual([]);
  });

  it('выход за каталог канала (core/, controllers/ раннера) относительным путём и по имени пакета раннера — нарушения', () => {
    const imports = [
      "import { U7BotUiStory } from '../../../core/u7-bot-ui-story';",
      "import { buttons } from '../../../controllers/shared/buttons';",
      "import type { U7BotActor } from '@u7-scl/bot/src/core/u7-bot-app-meta';",
    ];
    const lines = scan(file(CHANNEL, imports.join('\n')));

    expect(lines).toHaveLength(imports.length);
    imports.forEach((source, i) => {
      const spec = /from '([^']+)'/.exec(source)?.[1] ?? '';
      const found = at(lines, CHANNEL, i + 1);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('D-OS-1');
      expect(found[0]).toContain(spec);
    });
  });

  it('@u7-scl/ui и относительный путь внутри каталога канала — без нарушений', () => {
    const text = [
      "import { OpenSchoolUiSetDef } from '@u7-scl/ui';",
      "import { SchoolHubView } from './school-hub.view';",
      "import { openSchoolBotViews } from '../open-school-bot.views';",
    ].join('\n');

    expect(scan(file(CHANNEL, text))).toEqual([]);
  });

  // Тест канала и общие тесты раннера: `runners/<r>/tests/`.
  const BOT_TEST = 'runners/u7-bot/src/ui/bot/a.test.ts';
  const BOT_KIT = 'runners/u7-bot/src/ui/bot/a.test-kit.ts';
  const BOT_SCHOOL_TEST = 'runners/u7-bot/src/ui/bot/school/a.test.ts';
  const OTHER_TEST = 'runners/other/src/ui/bot/a.test.ts';
  const APP =
    "import { createTestApp } from '../../../tests/helpers/test-app';";

  it('*.test.ts канала — помощник из своего runners/<r>/tests/ без нарушений', () => {
    const lines = scan(
      file(BOT_TEST, APP),
      file(BOT_KIT, APP),
      file(
        BOT_SCHOOL_TEST,
        "import { createTestApp } from '../../../../tests/helpers/test-app';",
      ),
      file(OTHER_TEST, APP),
    );

    expect(lines).toEqual([]);
  });

  it('*.test.ts канала — выход за каталог не в свой tests/ и в чужой tests/ — нарушения', () => {
    const cases = [
      {
        path: BOT_SCHOOL_TEST,
        text: "import { devPersona } from '../../../scripts/dev-persona';",
      },
      {
        path: BOT_TEST,
        text: "import { createTestApp } from '../../../../other/tests/helpers/test-app';",
      },
    ];
    const lines = scan(...cases.map(({ path, text }) => file(path, text)));

    expect(lines).toHaveLength(cases.length);
    for (const { path, text } of cases) {
      const found = at(lines, path, 1);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain(
        'не выходит относительным путём за свой каталог',
      );
      expect(found[0]).toContain(/from '([^']+)'/.exec(text)?.[1] ?? '');
    }
  });

  it('не тест канала — импорт из tests/ по-прежнему нарушение', () => {
    const lines = scan(file(CHANNEL, APP));

    expect(lines).toHaveLength(1);
    expect(at(lines, CHANNEL, 1)).toHaveLength(1);
    expect(lines[0]).toContain(
      'не выходит относительным путём за свой каталог',
    );
  });
});

describe('UiCodeScanner: запреты текста в обеих зонах', () => {
  const TEXT = [
    'const a = 1;',
    'type T = MdText;',
    'story.init(resolve);',
    'class A {',
    '  private x!: number;',
    '}',
    'const store = new AsyncLocalStorage();',
  ].join('\n');

  for (const path of [PKG, CHANNEL]) {
    it(`${path}: MdText, init(resolve, поле x!:, AsyncLocalStorage — по строке`, () => {
      const lines = scan(file(path, TEXT));

      expect(lines).toHaveLength(4);
      expect(at(lines, path, 2)[0]).toContain('MdText');
      expect(at(lines, path, 3)[0]).toContain('init(resolve');
      expect(at(lines, path, 5)).toHaveLength(1);
      expect(at(lines, path, 7)[0]).toContain('AsyncLocalStorage');
      expect(at(lines, path, 7)[0]).toContain('D-76');
    });
  }
});

describe('UiCodeScanner: охват', () => {
  it('файл вне зон не проверяется', () => {
    const text = [
      "import { md, type MdText } from '../../shared/markdown';",
      'const store = new AsyncLocalStorage();',
    ].join('\n');

    expect(
      scan(
        file('runners/u7-bot/src/controllers/school/a.ts', text),
        file('backend/wish/src/a.ts', text),
        file('scripts/a.ts', text),
      ),
    ).toEqual([]);
  });
});
