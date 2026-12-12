import { randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname } from 'node:path';
import type { Timestamp } from 'dmg-core';
import type { JobRunRepo } from 'dmg-core/app';
import type { Logger } from '../logger';

/** Источник записей хранилища в логгере. */
const SOURCE = 'job-run-repo';

/** Формат файла истории: имя задания → Timestamp последнего прогона (с диска не проверен — guard в `getLastRunAt`). */
type JobRunFile = {
  readonly version: 1;
  readonly lastRuns: Record<string, number>;
};

/**
 * История прогонов заданий в JSON-файле (порт `JobRunRepo`): переживает
 * рестарт, поэтому упущенный запуск догоняется один раз, а не на каждом старте.
 * Файл читается лениво при первом обращении и кэшируется — один экземпляр на
 * файл в процессе; пишется синхронно после каждого прогона, атомарно — схемой
 * `JsonFile` пакета (временный файл рядом и `rename`), но синхронно: порт
 * `JobRunRepo` синхронный. Читатель видит прежний файл или новый целиком.
 * @see node_modules/dmg-core/docs/guides/job.md
 */
export class JobRunJsonRepo implements JobRunRepo {
  private readonly filePath: string;
  private readonly logger: Logger;
  private cache: JobRunFile | undefined;

  constructor(filePath: string, logger: Logger) {
    this.filePath = filePath;
    this.logger = logger;
  }

  /** Момент последнего прогона; значение не Timestamp (строка, дробное, отрицательное, `null`) — `undefined` и предупреждение. */
  getLastRunAt(jobName: string): Timestamp | undefined {
    const at = this.read().lastRuns[jobName];
    if (at === undefined) return undefined;
    if (!Number.isSafeInteger(at) || at < 0) {
      this.logger.warn(
        SOURCE,
        `Дата последнего прогона задания '${jobName}' в файле ${this.filePath} не читается, прогон считается отсутствующим`,
        { value: at },
      );
      return undefined;
    }
    return at;
  }

  setLastRunAt(jobName: string, at: Timestamp): void {
    this.write({
      version: 1,
      lastRuns: {
        ...this.read().lastRuns,
        [jobName]: at,
      },
    });
  }

  /**
   * История с диска (лениво, один раз); нет файла или он повреждён — пустая:
   * misfire не сработает один цикл, для идемпотентных job'ов это безопаснее,
   * чем падение.
   */
  private read(): JobRunFile {
    if (this.cache !== undefined) return this.cache;

    if (!existsSync(this.filePath)) {
      this.cache = { version: 1, lastRuns: {} };
      return this.cache;
    }

    try {
      const parsed = JSON.parse(
        readFileSync(this.filePath, 'utf8'),
      ) as Partial<JobRunFile>;
      this.cache = { version: 1, lastRuns: parsed.lastRuns ?? {} };
    } catch {
      this.logger.warn(
        SOURCE,
        `Файл истории прогонов ${this.filePath} повреждён, история начинается заново`,
      );
      this.cache = { version: 1, lastRuns: {} };
    }
    return this.cache;
  }

  /** Запись целиком: `<path>.<pid>.<uuid>.tmp`, затем `rename`; сбой — временный файл удаляется. */
  private write(data: JobRunFile): void {
    this.cache = data;
    const tmp = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;
    mkdirSync(dirname(this.filePath), { recursive: true });
    try {
      writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
      renameSync(tmp, this.filePath);
    } catch (error) {
      rmSync(tmp, { force: true });
      throw error;
    }
  }
}
