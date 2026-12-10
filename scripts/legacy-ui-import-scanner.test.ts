import { describe, expect, it } from 'bun:test';
import { LegacyUiImportScanner } from './legacy-ui-import-scanner';

// Снятые пути старого UI (legacy-ui, bridge, core, controllers, транспорт и
// сессии старого механизма) в раннер не возвращаются (D-OS-14). Признак — цель
// импорта, а не текст. Файлы в памяти; тест фиксирует `path:line` и ID,
// формулировку «почему» — нет.

const file = (path: string, text: string) => ({ path, text });

/** Пакеты раннеров по каталогу (как в `ui-code-scanner.test.ts`). */
const RUNNER_PACKAGES = {
  'runners/u7-bot/': '@u7-scl/bot',
};

const MAIN = 'runners/u7-bot/src/main.ts';
const E2E = 'runners/u7-bot/tests/e2e/a.test.ts';
const SCRIPT = 'scripts/a.ts';

const scan = (...files: { path: string; text: string }[]) =>
  new LegacyUiImportScanner(RUNNER_PACKAGES).check(files);

/** Строки нарушений одного места `path:line`. */
const at = (lines: readonly string[], path: string, line: number) =>
  lines.filter((entry) => entry.includes(`${path}:${line}: `));

describe('LegacyUiImportScanner: нарушения', () => {
  it.each([
    ['legacy-ui', MAIN, "import { a } from './legacy-ui/bot/ui-app';"],
    ['bridge раннера', MAIN, "import { a } from './bridge/transition-bridge';"],
    ['core раннера', MAIN, "import { a } from './core/ui-app';"],
    ['controllers раннера', MAIN, "import { a } from './controllers/x';"],
    [
      'пакет раннера из scripts',
      SCRIPT,
      "import { a } from '@u7-scl/bot/src/legacy-ui/bot/x';",
    ],
    [
      'токен bridge через дефис',
      E2E,
      "import { w } from '../helpers/bridge-world';",
    ],
    [
      'токен bridge в середине имени через дефис',
      MAIN,
      "import { a } from './x-bridge-controller';",
    ],
    [
      'токен bridge перед первой точкой',
      MAIN,
      "import { a } from './bridge.codes';",
    ],
    ['bot-transport', MAIN, "import { a } from './infra/bot-transport';"],
    [
      'test-bot-transport',
      E2E,
      "import { a } from '../helpers/test-bot-transport';",
    ],
    [
      'bot-transport через явный index',
      MAIN,
      "import { a } from './infra/bot-transport/index';",
    ],
  ])('%s — нарушение D-OS-14 на своей строке', (_name, path, text) => {
    const spec = /'([^']+)'/.exec(text)?.[1] ?? '';
    const lines = scan(file(path, `const a = 1;\n${text}`));

    const found = at(lines, path, 2);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('D-OS-14');
    expect(found[0]).toContain(spec);
  });

  it('несколько нарушений в файле — строка на каждое', () => {
    const text = [
      "import { a } from './legacy-ui/x';",
      "import { ok } from './shared/markdown';",
      "import { b } from './short-id';",
    ].join('\n');
    const lines = scan(file(MAIN, text));

    expect(lines).toHaveLength(2);
    expect(at(lines, MAIN, 1)).toHaveLength(1);
    expect(at(lines, MAIN, 3)).toHaveLength(1);
  });
});

describe('LegacyUiImportScanner: без нарушений', () => {
  it.each([
    [
      'живой shared/markdown из scripts',
      SCRIPT,
      "import { m } from '../runners/u7-bot/src/shared/markdown';",
    ],
    [
      'markdown-validator в shared',
      'runners/u7-bot/src/shared/x.ts',
      "import { v } from './markdown-validator';",
    ],
    [
      'update-dispatcher',
      'runners/u7-bot/src/shared/x.ts',
      "import { d } from '../ui/update-dispatcher';",
    ],
    ['dmg-ui', MAIN, "import { a } from 'dmg-ui';"],
    ['npm-пакет some-bridge', MAIN, "import { a } from 'some-bridge';"],
    [
      'platform/core вне раннера',
      SCRIPT,
      "import { a } from '../platform/core/x';",
    ],
    ['abridged — не токен bridge', MAIN, "import { a } from './abridged';"],
  ])('%s — чисто', (_name, path, text) => {
    expect(scan(file(path, text))).toEqual([]);
  });
});
