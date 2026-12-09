/**
 * migrate-user-names — приводит имена пользователей к правилу имени:
 * непригодные имена и прежнее «друг» становятся «Без имени»
 * (`nameSource: 'default'`); имена, заданные людьми, не трогаются. Одноразово.
 *
 * Использование:
 *   bun run scripts/migrate-user-names.ts --dry-run   # только отчёт
 *   bun run scripts/migrate-user-names.ts             # отчёт → [y/N] → запись
 *
 * Каталог данных — `DB_DIR` (по умолчанию `data`). Запись — только после
 * подтверждения `y`.
 *
 * ⚠️ Перед запуском на живых данных: остановить бота (`pm2 stop u7-school-bot`)
 * и сделать `bun run backup`; порядок — `docs/ops/data.md`.
 */
import { resolve } from 'node:path';
import { DATA_FILES } from '@u7-scl/assembly';
import { UserJsonRepo } from '@u7-scl/be-user';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import type { Timestamp } from 'dmg-core';
import { UserNamesMigration } from './user-names-migration';
import type { MigrationIo, NamePlan } from './user-names-migration.types';

const consoleIo: MigrationIo = {
  log: (line) => console.log(line),
  error: (line) => console.error(line),
  prompt: (question) => prompt(question),
};

const DRY_RUN_FLAG = '--dry-run';

/** Командная строка миграции имён: флаги, отчёт, подтверждение, применение. */
export class MigrateUserNamesCli {
  constructor(
    private readonly io: MigrationIo,
    private readonly now: () => Timestamp = Date.now,
  ) {}

  /** Возвращает код выхода. */
  async run(argv: readonly string[], dbDir: string): Promise<number> {
    const unknown = argv.find((arg) => arg !== DRY_RUN_FLAG);
    if (unknown !== undefined) {
      this.io.error(`❌ Неизвестный флаг: ${unknown}`);
      return 1;
    }
    try {
      return await this.execute(argv.includes(DRY_RUN_FLAG), dbDir);
    } catch (error) {
      this.io.error(
        `❌ Ошибка: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }

  private async execute(dryRun: boolean, dbDir: string): Promise<number> {
    const dir = resolve(dbDir);
    this.io.log(`Каталог данных: ${dir}`);
    const repo = new UserJsonRepo(resolve(dir, DATA_FILES.user));
    const migration = new UserNamesMigration(repo, this.now);
    const plan = await migration.plan();
    this.report(plan);

    if (dryRun) {
      this.io.log('🔍 DRY-RUN: данные НЕ изменены.');
      return 0;
    }
    if (plan.changes.length === 0) {
      this.io.log('Менять нечего.');
      return 0;
    }
    const answer = this.io.prompt(
      `Применить к ${plan.changes.length} записям? [y/N]:`,
    );
    if (answer?.trim() !== 'y') {
      this.io.log('Отменено.');
      return 0;
    }

    const result = await migration.apply(plan);
    this.io.log(
      `✅ Записано: ${result.written}${
        result.stale > 0 ? `, устарело (пропущено): ${result.stale}` : ''
      }`,
    );
    for (const f of result.failed) {
      this.io.error(`❌ ${f.uuid.slice(0, 8)}: ${f.message}`);
    }
    return result.failed.length === 0 ? 0 : 1;
  }

  /** Telegram ID и ник в отчёт не попадают. */
  private report(plan: NamePlan): void {
    for (const c of plan.changes) {
      this.io.log(
        `${c.uuid.slice(0, 8)}  ${JSON.stringify(c.from)} (${[...c.from].length} зн.) → ${JSON.stringify(USER_NAME_DEFAULT)}  — ${c.reason}`,
      );
    }
    if (plan.cleanable.length > 0) {
      this.io.log('Пригодны, но чистка изменила бы (не меняются):');
      for (const c of plan.cleanable) {
        this.io.log(
          `${c.uuid.slice(0, 8)}  ${JSON.stringify(c.name)} → ${JSON.stringify(c.cleaned)}`,
        );
      }
    }
    this.io.log(
      `Всего: ${plan.total}; изменится: ${plan.changes.length}; пригодны: ${plan.kept.suitable}; задано человеком: ${plan.kept.given}; пригодны, но чистка изменила бы: ${plan.cleanable.length}`,
    );
  }
}

if (import.meta.main) {
  new MigrateUserNamesCli(consoleIo)
    .run(process.argv.slice(2), process.env.DB_DIR ?? 'data')
    .then((code) => process.exit(code));
}
