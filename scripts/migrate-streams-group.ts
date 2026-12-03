/**
 * `migrate-streams-group` — идемпотентная миграция данных под новый механизм
 * групп потоков (после выкатки удаляется). Вырезает из сырых JSON поля, которых
 * в строгих схемах нового кода больше нет: `telegramGroupId` и
 * `telegramGroupInvite` у потоков, `params.attempts` у адресов экрана
 * `streamEnroll` (ссылки и снимки бесед), `dialog` и `screen` старого мастера
 * `mentor/create-stream` у сессий бота (в них кодовое слово потока лежит
 * открытым текстом).
 *
 * Файлы читаются и пишутся напрямую: запись через репозиторий двигает
 * `updatedAt`, а у старых выпускников срок пересмотра — `updatedAt` — поехал бы.
 * Сначала читаются все файлы, затем пишутся изменённые: битый файл — отказ до
 * первой записи. Круг пересмотра выпускников засевается только флагом
 * `--seed-review`: это данные, а решение принимает владелец данных.
 *
 * Использование:
 *   bun run scripts/migrate-streams-group.ts [--dry-run] [--seed-review]
 *   DB_DIR=./data/fixtures bun run scripts/migrate-streams-group.ts --dry-run
 *
 * @see docs/streams-group-transition.md
 */

import {
  chmod,
  readdir,
  readFile,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { U7_SCHOOL_ID } from '@u7-scl/assembly';
import { GroupReviewId } from '../backend/stream/src/group-review/group-review-id';

/** Поля потока прежнего механизма групп: в `StreamState` их больше нет. */
const LEGACY_GROUP_FIELDS = ['telegramGroupId', 'telegramGroupInvite'] as const;
/**
 * Экран набора на поток: его адрес держал `attempts`. В ссылке и снимке беседы
 * id экрана полный — приложение UI, UI-модуль, экран.
 */
const ENROLL_SCREEN = 'openSchoolUi/streams/streamEnroll';
/** Поле адреса, которое не проходит строгую схему нового кода. */
const ATTEMPTS = 'attempts';
/** Ссылка таблицы беседы, ведущая на адрес: только её адрес мигрируется. */
const OPEN_REF = 'open';
/** Путь диалога удалённого мастера создания потока. */
const LEGACY_WIZARD_PATH = 'mentor/create-stream';

const STREAMS = 'streams/streams.json';
const REVIEWS = 'streams/group-reviews.json';
const SESSIONS = 'bot/sessions.json';
const LINKS = 'links/open-school-bot';
const CONVERSATIONS = 'conversations/open-school-bot';

/** Допустимые флаги CLI: всё прочее — опечатка, а не «продолжай как обычно». */
const FLAGS = ['--dry-run', '--seed-review'] as const;

const USAGE = `Допустимые флаги: ${FLAGS.join(', ')}`;

/** Ввод-вывод скрипта: подменяется в тестах. */
export interface MigrationIo {
  log(line: string): void;
  error(line: string): void;
  /** Вопрос оператору; `null` — ввода нет. */
  prompt(question: string): string | null;
}

export interface MigrationOptions {
  /** Каталог данных (`DB_DIR`). */
  dbDir: string;
  /** Засеять круг пересмотра выпускников, если файла нет или он пуст. */
  seedReview: boolean;
  /** Момент прогона для `requestedAt`/`createdAt` круга. */
  now: () => number;
}

/** Итог по одному файлу (каталогу файлов): сколько прочитано и что изменится. */
export interface FileReport {
  path: string;
  records: number;
  changes: number;
}

export interface MigrationPlan {
  files: FileReport[];
  changes: number;
}

/** JSON-объект файла данных: поля читаются по имени, структура не проверяется. */
type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Текст файла данных: тот же отступ, что у репозиториев модулей. */
const serialize = (data: unknown): string => JSON.stringify(data, null, 2);

/** Копия объекта без перечисленных полей. */
const without = (data: JsonObject, keys: readonly string[]): JsonObject =>
  Object.fromEntries(
    Object.entries(data).filter(([key]) => !keys.includes(key)),
  );

/**
 * Битый файл данных: не разбирается или не той формы. Текст ошибки разбора не
 * переносится: парсер вставляет в него кусок файла, а там значения полей.
 */
const brokenFile = (rel: string): Error =>
  new Error(`Битый файл данных: ${rel}`);

const parseJson = (text: string, rel: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    throw brokenFile(rel);
  }
};

/**
 * Запись во временный файл рядом с целевым и `rename`: читатель видит старый или
 * новый файл целиком, недописанного нет. Права целевого файла сохраняются.
 */
async function writeAtomic(file: string, text: string): Promise<void> {
  const temp = `${file}.tmp-${process.pid}`;
  const mode = await fileMode(file);
  await writeFile(temp, text, 'utf8');
  if (mode !== undefined) await chmod(temp, mode);
  await rename(temp, file);
}

/** Права файла (только `0o777`); `undefined` — файла нет. */
async function fileMode(file: string): Promise<number | undefined> {
  try {
    return (await stat(file)).mode & 0o777;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/**
 * Правка одного файла данных: считает, что изменится (`plan`), и пишет только
 * изменённое (после `plan` всех файлов).
 */
abstract class FileMigration {
  abstract readonly relPath: string;

  constructor(protected readonly dbDir: string) {}

  abstract plan(): Promise<FileReport>;

  /** Записывает то, что накопил `plan`: диск меняется только при изменениях. */
  async write(): Promise<void> {
    await this.save();
  }

  /** Запись изменённого: неизменённые файлы не переписываются. */
  protected abstract save(): Promise<void>;

  protected file(rel: string): string {
    return join(this.dbDir, rel);
  }

  /** Текст файла; `null` — файла нет. */
  protected async readText(rel: string): Promise<string | null> {
    try {
      return await readFile(this.file(rel), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }
}

/**
 * Файл со списком записей: читается целиком, пишется целиком и только при
 * изменениях.
 */
abstract class ArrayFileMigration extends FileMigration {
  protected text: string | null = null;

  protected async readArray(): Promise<unknown[]> {
    const text = await this.readText(this.relPath);
    if (text === null) return [];
    const data = parseJson(text, this.relPath);
    if (!Array.isArray(data)) throw brokenFile(this.relPath);
    return data;
  }

  protected async save(): Promise<void> {
    if (this.text === null) return;
    await writeAtomic(this.file(this.relPath), this.text);
  }
}

/** Список записей: поле вырезается у каждой записи отдельно. */
abstract class RecordListMigration extends ArrayFileMigration {
  /** Запись без устаревших полей; `null` — менять нечего. */
  protected abstract clean(record: JsonObject): JsonObject | null;

  async plan(): Promise<FileReport> {
    const rows = await this.readArray();
    let changes = 0;
    // Не-объект полей не держит: миграция — не валидатор, такую запись не трогаем.
    const cleaned = rows.map((row) => {
      if (!isObject(row)) return row;
      const next = this.clean(row);
      if (next === null) return row;
      changes++;
      return next;
    });
    this.text = changes > 0 ? serialize(cleaned) : null;
    return { path: this.relPath, records: rows.length, changes };
  }
}

/**
 * Каталог JSON-файлов (по файлу на адрес или снимок беседы): правка пофайлово.
 * `changes` — число изменённых файлов, `records` — число прочитанных.
 */
abstract class DirectoryMigration extends FileMigration {
  private readonly pending = new Map<string, string>();

  /** Файл после правки; `null` — менять нечего. */
  protected abstract cleanFile(data: JsonObject): JsonObject | null;

  async plan(): Promise<FileReport> {
    const names = await this.listJson();
    this.pending.clear();
    let changes = 0;
    for (const name of names) {
      const rel = join(this.relPath, name);
      const text = await this.readText(rel);
      if (text === null) continue;
      const data = parseJson(text, rel);
      if (!isObject(data)) throw brokenFile(rel);
      const next = this.cleanFile(data);
      if (next === null) continue;
      changes++;
      this.pending.set(rel, serialize(next));
    }
    return { path: this.relPath, records: names.length, changes };
  }

  protected async save(): Promise<void> {
    for (const [rel, text] of this.pending) {
      await writeAtomic(this.file(rel), text);
    }
  }

  /**
   * Адрес экрана без `params.attempts`; `null` — это не адрес `streamEnroll`
   * или вырезать из него нечего.
   */
  protected cutAttempts(address: unknown): JsonObject | null {
    if (!isObject(address) || address.screen !== ENROLL_SCREEN) return null;
    const params = address.params;
    if (!isObject(params) || !(ATTEMPTS in params)) return null;
    return { ...address, params: without(params, [ATTEMPTS]) };
  }

  private async listJson(): Promise<string[]> {
    const dir = this.file(this.relPath);
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
        .map((entry) => entry.name)
        .sort();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  }
}

/** Потоки: прежние поля группы (группа потока больше не сущность потока). */
class StreamsFileMigration extends RecordListMigration {
  readonly relPath = STREAMS;

  protected clean(record: JsonObject): JsonObject | null {
    const present = LEGACY_GROUP_FIELDS.some((field) => field in record);
    return present ? without(record, LEGACY_GROUP_FIELDS) : null;
  }
}

/** Сессии бота: `dialog` и `screen` удалённого мастера хранили кодовое слово открытым. */
class SessionsFileMigration extends RecordListMigration {
  readonly relPath = SESSIONS;

  protected clean(record: JsonObject): JsonObject | null {
    const session = record.session;
    if (!isObject(session)) return null;
    const dialog = session.dialog;
    if (!isObject(dialog) || dialog.path !== LEGACY_WIZARD_PATH) return null;
    return { ...record, session: without(session, ['dialog', 'screen']) };
  }
}

/** Ссылки на экраны: файл — сам адрес. */
class LinkFilesMigration extends DirectoryMigration {
  readonly relPath = LINKS;

  protected cleanFile(data: JsonObject): JsonObject | null {
    return this.cutAttempts(data);
  }
}

/**
 * Снимки бесед: адрес `streamEnroll` лежит в четырёх местах — активный экран,
 * черновик мастера, открытые ссылки таблицы и пройденный путь. `draft.form` —
 * ввод человека, а не адрес: его не трогаем.
 */
class ConversationFilesMigration extends DirectoryMigration {
  readonly relPath = CONVERSATIONS;

  protected cleanFile(snapshot: JsonObject): JsonObject | null {
    const next: JsonObject = { ...snapshot };
    let changed = false;

    const refs = next.refs;
    if (Array.isArray(refs)) {
      let refsChanged = false;
      const cleaned = refs.map((ref) => {
        if (!isObject(ref) || ref.kind !== OPEN_REF) return ref;
        const address = this.cutAttempts(ref.address);
        if (address === null) return ref;
        refsChanged = true;
        return { ...ref, address };
      });
      if (refsChanged) {
        changed = true;
        next.refs = cleaned;
      }
    }

    const screen = next.screen;
    if (isObject(screen) && isObject(screen.instance)) {
      const instance = screen.instance;
      const address = this.cutAttempts(instance.address);
      if (address !== null) {
        changed = true;
        next.screen = { ...screen, instance: { ...instance, address } };
      }
    }

    const draft = next.draft;
    if (isObject(draft)) {
      const address = this.cutAttempts(draft.address);
      if (address !== null) {
        changed = true;
        next.draft = { ...draft, address };
      }
    }

    const path = next.path;
    if (Array.isArray(path)) {
      let pathChanged = false;
      const cleaned = path.map((step) => {
        if (!isObject(step)) return step;
        const address = this.cutAttempts(step.address);
        if (address === null) return step;
        pathChanged = true;
        return { ...step, address };
      });
      if (pathChanged) {
        changed = true;
        next.path = cleaned;
      }
    }

    return changed ? next : null;
  }
}

/**
 * Круг пересмотра выпускников: одна запись школы, чтобы Job не
 * спрашивал организаторов сразу после выкатки. Форма — `GroupReviewState`,
 * `version` 0 — как у нового агрегата.
 */
class ReviewSeedMigration extends ArrayFileMigration {
  readonly relPath = REVIEWS;

  constructor(
    dbDir: string,
    private readonly now: () => number,
  ) {
    super(dbDir);
  }

  async plan(): Promise<FileReport> {
    const rows = await this.readArray();
    const seed = rows.length === 0;
    this.text = seed ? serialize([this.record()]) : null;
    return { path: this.relPath, records: rows.length, changes: seed ? 1 : 0 };
  }

  private record(): JsonObject {
    const at = this.now();
    return {
      uuid: GroupReviewId.of(U7_SCHOOL_ID),
      createdAt: at,
      updatedAt: at,
      version: 0,
      requestedAt: at,
    };
  }
}

/** Миграция данных под новый механизм групп потоков: план и применение. */
export class StreamsGroupMigration {
  private readonly dbDir: string;
  private readonly targets: readonly FileMigration[];

  constructor(options: MigrationOptions) {
    const { dbDir, seedReview, now } = options;
    this.dbDir = dbDir;
    this.targets = [
      new StreamsFileMigration(dbDir),
      new LinkFilesMigration(dbDir),
      new ConversationFilesMigration(dbDir),
      new SessionsFileMigration(dbDir),
      ...(seedReview ? [new ReviewSeedMigration(dbDir, now)] : []),
    ];
  }

  /** Что и где изменится; диск не меняется. */
  async plan(): Promise<MigrationPlan> {
    await this.assertDataDir();
    return this.collect((target) => target.plan());
  }

  /** Правка: план по всем файлам, затем запись изменённых — по порядку. */
  async apply(): Promise<MigrationPlan> {
    const plan = await this.plan();
    for (const target of this.targets) await target.write();
    return plan;
  }

  /** Каталог данных опознаётся по файлу потоков: без него прогон бессмыслен. */
  private async assertDataDir(): Promise<void> {
    const streams = join(this.dbDir, STREAMS);
    try {
      if ((await stat(streams)).isFile()) return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    throw new Error(`Каталог данных без ${STREAMS}: ${resolve(this.dbDir)}`);
  }

  private async collect(
    each: (target: FileMigration) => Promise<FileReport>,
  ): Promise<MigrationPlan> {
    const files: FileReport[] = [];
    for (const target of this.targets) files.push(await each(target));
    return {
      files,
      changes: files.reduce((sum, file) => sum + file.changes, 0),
    };
  }
}

const consoleIo: MigrationIo = {
  log: (line) => console.log(line),
  error: (line) => console.error(line),
  prompt: (question) => prompt(question),
};

/**
 * Прогон из CLI: по умолчанию спрашивает подтверждение и пишет, с
 * `--dry-run` — только отчёт. Значения полей не печатаются: только пути и
 * счётчики.
 */
export async function run(
  argv: string[],
  dbDir = process.env.DB_DIR ?? 'data',
  io = consoleIo,
  now: () => number = Date.now,
): Promise<number> {
  const dryRun = argv.includes('--dry-run');
  const dataDir = resolve(dbDir);
  io.log(`Каталог данных: ${dataDir}`);

  const unknown = argv.filter((arg) => !FLAGS.includes(arg as never));
  if (unknown.length > 0) {
    io.error(`Неизвестный флаг: ${unknown.join(', ')}. ${USAGE}`);
    return 1;
  }

  try {
    const migration = new StreamsGroupMigration({
      dbDir: dataDir,
      seedReview: argv.includes('--seed-review'),
      now,
    });
    const plan = await migration.plan();
    io.log(`Режим: ${dryRun ? 'сухой прогон' : 'запись'}`);
    for (const file of plan.files) {
      io.log(
        `${file.path} — записей: ${file.records}, изменений: ${file.changes}`,
      );
    }
    io.log(`Всего изменений: ${plan.changes}`);

    if (dryRun || plan.changes === 0) return 0;

    const answer = io.prompt('Применить изменения? (y — да, иное — отмена): ');
    if (answer?.trim().toLowerCase() !== 'y') {
      io.log('Отменено: файлы не изменены.');
      return 0;
    }

    const applied = await migration.apply();
    io.log(`Готово: изменено — ${applied.changes}.`);
    return 0;
  } catch (error) {
    io.error(
      `Ошибка миграции: ${error instanceof Error ? error.message : error}`,
    );
    return 1;
  }
}

if (import.meta.main) {
  run(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(
        '❌ Ошибка:',
        error instanceof Error ? error.message : error,
      );
      process.exit(1);
    });
}
