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
    ['bridge', MAIN, "import { a } from './bridge/transition-bridge';"],
    ['core раннера', MAIN, "import { a } from './core/ui-app';"],
    ['controllers раннера', MAIN, "import { a } from './controllers/x';"],
    [
      'пакет раннера из scripts',
      SCRIPT,
      "import { a } from '@u7-scl/bot/src/legacy-ui/bot/x';",
    ],
    [
      'пакет раннера из tests',
      E2E,
      "import { a } from '@u7-scl/bot/src/bridge/y';",
    ],
    ['динамический import()', MAIN, "const m = await import('./bridge/x');"],
    ['побочный import', MAIN, "import './legacy-ui/y';"],
    ['export * from', MAIN, "export * from './core/ui-app';"],
    ['export { } from', MAIN, "export { A } from '../bridge/b';"],
    [
      'bridge-world в тестах',
      E2E,
      "import { w } from '../helpers/bridge-world';",
    ],
    [
      'test-bot-transport',
      E2E,
      "import { a } from '../helpers/test-bot-transport';",
    ],
    ['bot-transport', MAIN, "import { a } from './infra/bot-transport';"],
    [
      'bot-transport через явный index',
      MAIN,
      "import { a } from './infra/bot-transport/index';",
    ],
    [
      'токен bridge в имени после точки',
      MAIN,
      "import { a } from './bridge.codes';",
    ],
    [
      'токен bridge через дефис',
      MAIN,
      "import { a } from './x-bridge-controller';",
    ],
  ])('%s — нарушение D-OS-14 на своей строке', (_name, path, text) => {
    const spec = /'([^']+)'/.exec(text)?.[1] ?? '';
    const lines = scan(file(path, `const a = 1;\n${text}`));

    const found = at(lines, path, 2);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('D-OS-14');
    expect(found[0]).toContain(spec);
  });

  it('многострочный import — номер строки у from', () => {
    const text = "import {\n  a,\n  b,\n} from './infra/bot-transport';";
    const lines = scan(file(MAIN, text));

    expect(lines).toHaveLength(1);
    expect(at(lines, MAIN, 4)).toHaveLength(1);
    expect(lines[0]).toContain('D-OS-14');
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

  it('путь в строке и комментарии без импорта — чисто', () => {
    const text = [
      "const note = 'старый ./legacy-ui/x снят';",
      '// see ./bridge/x',
    ].join('\n');

    expect(scan(file(MAIN, text))).toEqual([]);
  });
});
