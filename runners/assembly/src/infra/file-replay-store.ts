import { createHash } from 'node:crypto';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import type { Clock, ReplayClaim, ReplayStore } from 'dmg-core/app';
import * as v from 'valibot';

/** Сколько живёт запись отсева по умолчанию: 24 ч (D-56 пакета). */
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

/** Запись в файле: ключ, владелец, хэш входа, ответ (нет — «в работе»), срок. */
const ReplayEntrySchema = v.object({
  key: v.string(),
  token: v.string(),
  inputHash: v.string(),
  answered: v.boolean(),
  answer: v.unknown(),
  expiresAt: v.number(),
});

/** Запись старого формата: сырой вход вместо `inputHash` — такие файлы удаляются. */
const LegacyReplayEntrySchema = v.object({
  key: v.string(),
  input: v.string(),
});

type ReplayEntry = v.InferOutput<typeof ReplayEntrySchema>;

/**
 * Файловый `ReplayStore` (D-56 пакета `dmg-core`): записи отсева повторов
 * команд переживают рестарт. Запись — файл по хэшу ключа, атомарно; вход
 * хранится хэшем, ответ — как есть. При открытии снимаются просроченные и
 * «в работе» записи, файлы старого формата (сырой вход) удаляются при
 * открытии, битые пропускаются. Операции идут по одной (очередь),
 * хранилище — для одного процесса; каталог вне git и бэкапа (как `oplog`).
 *
 * @see ./file-replay-store.test.ts
 */
export class FileReplayStore implements ReplayStore {
  /** Порядок вставки — порядок последней записи, значит и истечения срока. */
  private readonly entries = new Map<string, ReplayEntry>();
  /** Хвост очереди операций. */
  private tail: Promise<unknown> = Promise.resolve();

  private constructor(
    private readonly dir: string,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}

  /** `sha256` значения: вход для сверки повтора и ключ — только хэшем. */
  private static hashOf(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  /** Открывает хранилище над каталогом (создаёт его) и читает записи. */
  static async open(options: {
    readonly dir: string;
    readonly clock: Clock;
    readonly ttlMs?: number;
  }): Promise<FileReplayStore> {
    const store = new FileReplayStore(
      options.dir,
      options.clock,
      options.ttlMs ?? DEFAULT_TTL_MS,
    );
    await mkdir(options.dir, { recursive: true });
    await store.load();
    return store;
  }

  claim(key: string, input: string): Promise<ReplayClaim> {
    return this.serial(async () => {
      await this.forgetExpired();
      const entry = this.entries.get(key);
      const inputHash = FileReplayStore.hashOf(input);
      if (entry === undefined) {
        const token = crypto.randomUUID();
        await this.put({
          key,
          token,
          inputHash,
          answered: false,
          answer: null,
        });
        return { kind: 'claimed', token };
      }
      if (entry.inputHash !== inputHash) {
        return { kind: 'conflict', reason: 'input' };
      }
      if (!entry.answered) return { kind: 'conflict', reason: 'in_progress' };
      return { kind: 'answered', answer: structuredClone(entry.answer) };
    });
  }

  complete(key: string, token: string, answer: unknown): Promise<void> {
    return this.serial(async () => {
      await this.forgetExpired();
      const entry = this.entries.get(key);
      if (entry?.token !== token) return;
      await this.put({
        ...entry,
        answered: true,
        answer: structuredClone(answer),
      });
    });
  }

  release(key: string, token: string): Promise<void> {
    return this.serial(async () => {
      if (this.entries.get(key)?.token !== token) return;
      await this.forget(key);
    });
  }

  /** Ставит операцию в очередь: следующая начнётся после её завершения. */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.tail.then(fn, fn);
    this.tail = next.catch(() => undefined);
    return next;
  }

  /** Читает записи каталога; просроченные и «в работе» снимает с файлом. */
  private async load(): Promise<void> {
    const now = this.clock();
    const loaded: ReplayEntry[] = [];
    for (const name of await readdir(this.dir)) {
      if (!name.endsWith('.json')) continue;
      const entry = await this.read(name);
      if (entry === undefined) continue;
      if (!entry.answered || entry.expiresAt <= now) {
        await rm(this.file(entry.key), { force: true });
        continue;
      }
      loaded.push(entry);
    }
    loaded.sort((a, b) => a.expiresAt - b.expiresAt);
    for (const entry of loaded) this.entries.set(entry.key, entry);
  }

  /** Запись файла; старый формат снимается с файлом, битый — `undefined`. */
  private async read(name: string): Promise<ReplayEntry | undefined> {
    const file = path.join(this.dir, name);
    try {
      const raw: unknown = JSON.parse(await readFile(file, 'utf8'));
      const parsed = v.safeParse(ReplayEntrySchema, raw);
      if (parsed.success) return parsed.output;
      // Ошибка удаления старых записей открытие не роняет: файл останется.
      if (v.is(LegacyReplayEntrySchema, raw)) {
        await rm(file, { force: true });
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  /** Записывает в конец порядка со свежим сроком: память и файл. */
  private async put(entry: Omit<ReplayEntry, 'expiresAt'>): Promise<void> {
    const stored = { ...entry, expiresAt: this.clock() + this.ttlMs };
    this.entries.delete(entry.key);
    this.entries.set(entry.key, stored);
    const file = this.file(entry.key);
    await writeFile(`${file}.tmp`, JSON.stringify(stored));
    await rename(`${file}.tmp`, file);
  }

  /** Снимает запись: память и файл. */
  private async forget(key: string): Promise<void> {
    this.entries.delete(key);
    await rm(this.file(key), { force: true });
  }

  /** Снимает истёкшие записи с начала порядка — они там самые старые. */
  private async forgetExpired(): Promise<void> {
    const now = this.clock();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt > now) break;
      await this.forget(key);
    }
  }

  /** Файл записи: ключ содержит `/`, `:`, `#` — имя из хеша ключа. */
  private file(key: string): string {
    const hash = FileReplayStore.hashOf(key);
    return path.join(this.dir, `${hash}.json`);
  }
}
