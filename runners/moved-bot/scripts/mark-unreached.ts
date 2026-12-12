#!/usr/bin/env bun
/**
 * «Написать не сможет» всем, кто не открыл новый бот после переезда
 * (D-DEBT-39): признак `directChannel` остался от старого бота. Кто действовал
 * в новом боте от своего имени с его выкатки, — не трогаем; нажмёт «Старт»
 * позже — признак снимет сам бот (`TelegramGuests`).
 *
 * Без `--apply` — сухой прогон: только чтение, числа. С `--apply` — запись UC
 * `setDirectChannel` от имени каждого человека через приложение (след в логе
 * операций, канал `cli`, один `requestId` на запуск — по нему откат). Повторный
 * запуск безопасен: отмеченных не трогает. Откат — CHANGELOG `[Unreleased]`.
 *
 * Использование (на сервере, из корня рабочей копии):
 *   bun runners/moved-bot/scripts/mark-unreached.ts
 *   pm2 stop o-school-bot && bash scripts/backup.sh --name=before-d-debt-39 \
 *     && bun runners/moved-bot/scripts/mark-unreached.ts --apply; pm2 start o-school-bot
 *
 * Бот на время записи остановлен: один писатель `users.json`. Окружение:
 * `DB_DIR` (по умолчанию `./data`). `--since <ISO>` — начало работы нового
 * бота, по умолчанию выкатка `0.21.0`.
 */
import { join, resolve } from 'node:path';
import { DATA_FILES, OpenSchoolApp, TEST_SCHOOL } from '@o-scl/assembly';
import {
  SetDirectChannelUcDef,
  UserModuleDef,
} from '@o-scl/domain/user/contract';
import { OperationLogReader, Trace } from 'dmg-core/app';
import { NewBotReach } from '../src/new-bot-reach';
import type { ReachUser } from '../src/new-bot-reach.types';

/**
 * Выкатка `0.21.0`: процесс под новым токеном поставил вебхук `@o_scl_bot`
 * (лог `o-school-bot`); раньше в лог операций писал прежний код со старым ботом.
 */
const DEPLOYED = '2026-12-12T12:24:59Z';

const apply = process.argv.includes('--apply');
const sinceAt = process.argv.indexOf('--since');
const since = sinceAt === -1 ? DEPLOYED : process.argv[sinceAt + 1];
if (since === undefined || Number.isNaN(Date.parse(since))) {
  throw new Error('--since: ISO-время, например 2026-12-12T12:24:59Z');
}
const dbDir = resolve(process.env.DB_DIR || './data');

const usersFile = Bun.file(join(dbDir, DATA_FILES.user));
if (!(await usersFile.exists())) {
  throw new Error(`нет файла ${join(dbDir, DATA_FILES.user)}`);
}
const reach = new NewBotReach({
  users: (await usersFile.json()) as ReachUser[],
  operations: await new OperationLogReader(join(dbDir, 'oplog')).read({
    since,
  }),
  since: Date.parse(since),
});

const counts = reach.counts();
console.log(`Каталог: ${dbDir}; новый бот — с ${since}`);
console.log(
  `Людей: ${counts.total}; действовали в новом боте: ${counts.reached}; ` +
    `уже «написать не сможет»: ${counts.blocked}; получат признак: ${counts.marked}`,
);
if (!apply) {
  console.log('Сухой прогон: ничего не записано. Запись — с --apply.');
  process.exit(0);
}

// Корень сборки, как у `scripts/call-uc.ts`: init без таймеров job'ов; школа
// вызываемому UC не нужна.
const app = new OpenSchoolApp({
  mode: 'development',
  dbDir,
  communityGroup: TEST_SCHOOL.communityGroup,
  studentGroup: TEST_SCHOOL.studentGroup,
});
const trace = Trace.fromRequest({
  requestId: crypto.randomUUID(),
  channel: { name: 'cli' },
});
let written = 0;
const refused = new Map<string, number>();
for (const uuid of reach.unreached()) {
  const caller = await app.callers.resolve(uuid, trace);
  const result =
    caller.kind === 'guest'
      ? { ok: false as const, code: 'NOT_FOUND' }
      : await app.apiApp.dispatch(
          UserModuleDef,
          SetDirectChannelUcDef.command({ directChannel: 'blocked' }),
          caller,
          trace,
        );
  if (result.ok) {
    written++;
    continue;
  }
  const code = 'error' in result ? result.error.code : result.code;
  refused.set(code, (refused.get(code) ?? 0) + 1);
}
console.log(`Записано: ${written}; отказы: ${JSON.stringify([...refused])}`);
console.log(`Запуск: requestId ${trace.correlationId} в логе операций`);
process.exit(refused.size === 0 ? 0 : 1);
