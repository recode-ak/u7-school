/**
 * Код UI сверх слоёв фронта: канал бота `runners/<r>/src/ui` не импортирует
 * прежний UI (`src/legacy-ui/`, D-OS-5) и не выходит за свой каталог (тесту
 * канала открыт `runners/<r>/tests/`, D-OS-1); в канале, описании и пакетах
 * фронта — запреты текста прежнего UI (D-OS-7). Исполняет `arch:check`.
 * @see ./ui-code-scanner.test.ts
 */

import { posix } from 'node:path';
import type { SourceFile } from 'dmg-core/arch';

const IMPORT_RE =
  /(?:\b(?:import|export)\b[^;'"]*?\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])([^'"\n]+)\1/g;

/** Импорты и реэкспорты файла (в том числе динамические и многострочные) с номером строки. */
function importsOf(text: string): { spec: string; line: number }[] {
  return [...text.matchAll(IMPORT_RE)].map((m) => ({
    spec: m[2] ?? '',
    line: text.slice(0, (m.index ?? 0) + m[0].length).split('\n').length,
  }));
}

/** Описание и пакеты фронта: только запреты текста. */
const FRONT_ZONE = /^(platform\/ui|frontend\/[^/]+\/[^/]+)\/src\/.+\.ts$/;
/** Канал раннера: группа — каталог канала `runners/<r>/src/ui/`. */
const CHANNEL_ZONE = /^(runners\/[^/]+\/src\/ui\/).+\.ts$/;
/** Файл тестов или тестовых данных: ему открыты тестовые входы. */
const TEST_FILE = /\.test(-kit)?\.ts$/;

/** Каталог раннера канала `runners/<r>/src/ui/`: `runners/<r>/`. */
const runnerOf = (channel: string): string =>
  `${channel.split('/', 2).join('/')}/`;

/** Прежний UI любого раннера (D-OS-5). */
const LEGACY_UI_DIR = /^runners\/[^/]+\/src\/legacy-ui\//;

/** Запрет строки текста: шаблон и пояснение «что — почему». */
type TextBan = { readonly pattern: RegExp; readonly reason: string };

const TEXT_BANS: readonly TextBan[] = [
  {
    pattern: /\bMdText\b/,
    reason: 'MdText — разметка прежнего UI; текст строит TextBuilder',
  },
  {
    pattern: /\binit\(resolve\b/,
    reason:
      'init(resolve) — зависимости прежнего UI; данные идут в конструктор',
  },
  {
    pattern:
      /^\s*(?:(?:private|protected|readonly|static|declare|override)\s+)*[A-Za-z_$][\w$]*!:/,
    reason: 'поле с !: — значение без инициализации; поле задаёт конструктор',
  },
  {
    pattern: /\bAsyncLocalStorage\b/,
    reason:
      'AsyncLocalStorage — скрытое состояние вызова старого механизма бота (D-76); контекст идёт параметром',
  },
];

/** Сканер импортов и текста зон UI; файлы вне зон не проверяются. */
export class UiCodeScanner {
  /**
   * @param runnerPackages — пакеты раннеров, закрытые каналу по имени: имя по
   *   каталогу `runners/<r>/` (без сборки — её вход каналу открыт).
   */
  constructor(
    private readonly runnerPackages: Readonly<Record<string, string>>,
  ) {}

  /** Строки нарушений `<файл>:<строка>: <что> — <почему>`. */
  check(files: readonly SourceFile[]): string[] {
    return files.flatMap((file) => this.fileLines(file));
  }

  private fileLines(file: SourceFile): string[] {
    if (FRONT_ZONE.test(file.path)) return this.textBans(file);
    const channel = CHANNEL_ZONE.exec(file.path)?.[1];
    if (channel !== undefined) {
      return [...this.channelImports(file, channel), ...this.textBans(file)];
    }
    return [];
  }

  /**
   * Канал `channel` (`runners/<r>/src/ui/`) не импортирует прежний UI
   * (`src/legacy-ui/` любого раннера, D-OS-5) и не выходит за свой каталог —
   * относительным путём или по имени пакета раннера (`<имя>/src/…`
   * разрешается через ссылку workspace): беседа и представления — `dmg-ui`.
   * Исключение — тест канала: относительный путь в `runners/<r>/tests/` не
   * выход за канал, а общий тестовый вход (D-OS-1, уточнение 2026-11-21 —
   * `conductor/architecture/decisions.md`).
   */
  private channelImports(file: SourceFile, channel: string): string[] {
    const isTest = TEST_FILE.test(file.path);
    const runner = runnerOf(channel);
    return importsOf(file.text).flatMap(({ spec, line }) => {
      const byName = this.packageTarget(spec);
      const target =
        byName ??
        (spec.startsWith('.') ? UiCodeScanner.resolve(file.path, spec) : null);
      if (target === null) return [];
      const at = `${file.path}:${line}: import '${spec}' — D-OS-1:`;
      if (LEGACY_UI_DIR.test(`${target}/`)) {
        return [`${at} канал UI не импортирует прежний UI`];
      }
      if (byName === null) {
        if (UiCodeScanner.within(target, channel)) return [];
        if (isTest && UiCodeScanner.within(target, `${runner}tests/`)) {
          return [];
        }
      }
      return [`${at} канал UI не выходит относительным путём за свой каталог`];
    });
  }

  /** Путь в раннере по импорту его пакета (`<имя>`, `<имя>/…`); прочий спецификатор — `null`. */
  private packageTarget(spec: string): string | null {
    for (const [dir, name] of Object.entries(this.runnerPackages)) {
      if (spec === name) return dir;
      if (spec.startsWith(`${name}/`)) {
        return posix.normalize(`${dir}${spec.slice(name.length + 1)}`);
      }
    }
    return null;
  }

  private static resolve(path: string, spec: string): string {
    return posix.normalize(posix.join(posix.dirname(path), spec));
  }

  /** Путь `target` — каталог `dir` (`…/`) или внутри него (`../legacy-ui` — вход `index`). */
  private static within(target: string, dir: string): boolean {
    return `${target}/`.startsWith(dir);
  }

  private textBans(file: SourceFile): string[] {
    return file.text
      .split('\n')
      .flatMap((text, i) =>
        TEXT_BANS.filter((ban) => ban.pattern.test(text)).map(
          (ban) => `${file.path}:${i + 1}: ${ban.reason}`,
        ),
      );
  }
}
