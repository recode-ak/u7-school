#!/usr/bin/env bun
/**
 * Рассылка «бот переехал» старым ботом всем пользователям (D-DEBT-38): новый
 * бот первым писать не может. Порядок — студенты, начавшие или заполнившие
 * анкету, остальные; кто заблокировал бота, — пропуск и счёт.
 *
 * Только чтение `DB_DIR`: ничего не записывает. Без `--send` — сухой прогон:
 * число адресатов по группам и текст, без отправки.
 *
 * Использование (на сервере, из корня рабочей копии, после выкатки переезда):
 *   bun run --env-file .env.production runners/moved-bot/scripts/broadcast.ts
 *   bun run --env-file .env.production runners/moved-bot/scripts/broadcast.ts --send
 *
 * Окружение: `OLD_BOT_TOKEN` (шлёт он), `BOT_TOKEN` (username нового — `getMe`),
 * `DB_DIR` (по умолчанию `./data`). Темп — 10 сообщений в секунду, на 429 —
 * ожидание `retry_after` и до 3 повторов. Повторный запуск напишет всем ещё раз.
 */
import { join } from 'node:path';
import { DATA_FILES } from '@o-scl/assembly';
import { Api } from 'grammy';
import { MovedAudience } from '../src/moved-audience';
import type {
  AudienceQuestionnaire,
  AudienceStudent,
  AudienceUser,
} from '../src/moved-audience.types';
import { MovedBot } from '../src/moved-bot';
import { MovedBotStart } from '../src/moved-bot-start';
import { MovedBroadcast } from '../src/moved-broadcast';
import { TelegramMovedSender } from '../src/telegram-moved-sender';

const send = process.argv.includes('--send');
const dbDir = process.env.DB_DIR || './data';
const start = new MovedBotStart(process.env);
const tokens = start.tokens();

/** Список записей файла данных; файла нет — пусто (кроме пользователей). */
async function records<T>(file: string, required: boolean): Promise<T[]> {
  const handle = Bun.file(join(dbDir, file));
  if (!(await handle.exists())) {
    if (required) throw new Error(`нет файла ${join(dbDir, file)}`);
    return [];
  }
  return (await handle.json()) as T[];
}

const audience = new MovedAudience({
  users: (await records<AudienceUser>(DATA_FILES.user, true)).filter(
    (user) => Number.isInteger(user.telegramId) && user.telegramId > 0,
  ),
  students: await records<AudienceStudent>(DATA_FILES.student, false),
  questionnaires: await records<AudienceQuestionnaire>(
    DATA_FILES.questionnaire,
    false,
  ),
});

const recipients = audience.recipients();
const counts = audience.counts();
console.info(
  [
    `Каталог данных: ${dbDir}`,
    `Адресаты: ${recipients.length} — студенты ${counts.student}, анкета ${counts.questionnaire}, остальные ${counts.other}`,
    `Пропуск — заблокировали бота: ${audience.blocked()}`,
  ].join('\n'),
);

const target = await new Api(tokens.next).getMe().catch((error: unknown) => {
  throw new Error(`getMe нового бота — ${start.failure(error)}`);
});
const moved = new MovedBot({ username: target.username });
const preview = moved.announcement(0);
console.info(
  `\nТекст:\n${preview.text}\n[кнопка: ${preview.button.text} → ${preview.button.url}]`,
);

if (!send) {
  console.info(
    '\nСухой прогон: ничего не отправлено. Отправить — с флагом --send.',
  );
} else {
  const report = await new MovedBroadcast(
    {
      sender: new TelegramMovedSender(new Api(tokens.old), moved),
      pause: (ms) => Bun.sleep(ms),
      progress: (done, total) => {
        if (done % 25 === 0 || done === total) {
          console.info(`… ${done}/${total}`);
        }
      },
    },
    { gapMs: 100, retries: 3 },
  ).run(recipients);
  console.info(
    `\nИтог: доставлено ${report.sent}, заблокировали ${report.blocked}, отказ ${report.failed}`,
  );
  for (const [reason, count] of Object.entries(report.reasons)) {
    console.info(`  ${reason}: ${count}`);
  }
}
