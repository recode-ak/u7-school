/**
 * Проверка кода UI (D-OS-1): пакет набора UI `ui/<p>/src` импортирует только
 * белый список, канал `runners/<r>/src/ui` не импортирует прежний UI
 * (`runners/<r>/src/legacy-ui/`, D-OS-5) и не выходит относительным путём за
 * свой каталог; тесту канала (`*.test.ts`, `*.test-kit.ts`) открыты ещё и
 * общие тесты раннера `runners/<r>/tests/`.
 * В обеих зонах — запреты текста прежнего UI. Исполняет `bun run arch:check`.
 */
import { posix } from 'node:path';
import { type DomainFile, importsOf } from './domain-check';

/** Пакет набора UI: группа — каталог пакета `ui/<p>/`. */
const PACKAGE_ZONE = /^(ui\/[^/]+\/)src\/.+\.ts$/;
/** Канал раннера: группа — каталог канала `runners/<r>/src/ui/`. */
const CHANNEL_ZONE = /^(runners\/[^/]+\/src\/ui\/).+\.ts$/;
/** Файл тестов или тестовых данных: ему открыты тестовые входы. */
const TEST_FILE = /\.test(-kit)?\.ts$/;

/** Каталог раннера канала `runners/<r>/src/ui/`: `runners/<r>/`. */
const runnerOf = (channel: string): string =>
  `${channel.split('/', 2).join('/')}/`;

/** Входы, открытые всему коду пакета набора UI. */
const PACKAGE_ENTRIES = new Set([
  'dmg-ui',
  'dmg-core',
  'valibot',
  '@u7-scl/domain',
  '@u7-scl/kernel',
]);
/** Публичные входы модуля домена: контракт и тестовые данные. */
const DOMAIN_MODULE_ENTRY = /^@u7-scl\/domain\/[^/]+\/(contract|testing)$/;
/** Тестовые входы — только в `*.test.ts` и `*.test-kit.ts`. */
const TEST_ENTRIES = new Set([
  'bun:test',
  'dmg-ui/testing',
  'dmg-ui/testing/fixtures',
  'dmg-core/testing',
]);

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
  /** Строки нарушений `<файл>:<строка>: <что> — <почему>`. */
  check(files: readonly DomainFile[]): string[] {
    return files.flatMap((file) => this.fileLines(file));
  }

  private fileLines(file: DomainFile): string[] {
    const pkg = PACKAGE_ZONE.exec(file.path)?.[1];
    if (pkg !== undefined) {
      return [...this.packageImports(file, pkg), ...this.textBans(file)];
    }
    const channel = CHANNEL_ZONE.exec(file.path)?.[1];
    if (channel !== undefined) {
      return [...this.channelImports(file, channel), ...this.textBans(file)];
    }
    return [];
  }

  /** Белый список пакета `pkg` (`ui/<p>/`). */
  private packageImports(file: DomainFile, pkg: string): string[] {
    const isTest = TEST_FILE.test(file.path);
    return importsOf(file.text).flatMap(({ spec, line }) => {
      if (this.packageAllows(file.path, pkg, spec)) return [];
      if (TEST_ENTRIES.has(spec) && isTest) return [];
      const why = TEST_ENTRIES.has(spec)
        ? 'D-OS-1: тестовый вход — только в *.test.ts и *.test-kit.ts'
        : 'D-OS-1: пакет набора UI импортирует только dmg-ui, dmg-core, valibot, домен по входам и свой пакет';
      return [`${file.path}:${line}: import '${spec}' — ${why}`];
    });
  }

  private packageAllows(path: string, pkg: string, spec: string): boolean {
    if (PACKAGE_ENTRIES.has(spec) || DOMAIN_MODULE_ENTRY.test(spec)) {
      return true;
    }
    return UiCodeScanner.inside(path, spec, pkg);
  }

  /**
   * Канал `channel` (`runners/<r>/src/ui/`) не импортирует прежний UI раннера
   * (`runners/<r>/src/legacy-ui/`, D-OS-5) и не выходит относительным путём
   * за свой каталог: беседа и представления — `dmg-ui`. Исключение — тест
   * канала: помощники из `runners/<r>/tests/` не выход за канал, а общий
   * тестовый вход (D-OS-1, уточнение 2026-11-21 —
   * `conductor/architecture/decisions.md`).
   */
  private channelImports(file: DomainFile, channel: string): string[] {
    const isTest = TEST_FILE.test(file.path);
    const runner = runnerOf(channel);
    return importsOf(file.text).flatMap(({ spec, line }) => {
      if (!spec.startsWith('.')) return [];
      const at = `${file.path}:${line}: import '${spec}' — D-OS-1:`;
      if (UiCodeScanner.inside(file.path, spec, `${runner}src/legacy-ui/`)) {
        return [`${at} канал UI не импортирует прежний UI`];
      }
      if (UiCodeScanner.inside(file.path, spec, channel)) return [];
      if (isTest && UiCodeScanner.inside(file.path, spec, `${runner}tests/`)) {
        return [];
      }
      return [`${at} канал UI не выходит относительным путём за свой каталог`];
    });
  }

  /**
   * Относительный `spec` из файла `path` ведёт в каталог `dir` (`…/`) или
   * внутрь него (`../legacy-ui` — вход `index`); не относительный — нет.
   */
  private static inside(path: string, spec: string, dir: string): boolean {
    if (!spec.startsWith('.')) return false;
    const target = posix.normalize(posix.join(posix.dirname(path), spec));
    return `${target}/`.startsWith(dir);
  }

  private textBans(file: DomainFile): string[] {
    return file.text
      .split('\n')
      .flatMap((text, i) =>
        TEXT_BANS.filter((ban) => ban.pattern.test(text)).map(
          (ban) => `${file.path}:${i + 1}: ${ban.reason}`,
        ),
      );
  }
}
