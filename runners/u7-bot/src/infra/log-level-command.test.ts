import { describe, expect, test } from 'bun:test';
import { type Logger, LogLevel } from '@u7-scl/assembly';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import { Bot } from 'grammy';
import type { Update, UserFromGetMe } from 'grammy/types';
import type { BotContext } from '../context';
import { LogLevelCommand } from './log-level-command';

// Админ-команда `/log_level <уровень>`: обработчик оболочки до диспетчера
// моста. Отвечает только админ (по `adminTelegramIds`) в личном чате;
// остальным — молчание, и команда никуда не идёт дальше. Ответ — простой
// текст без `parse_mode`; в лог — уровень и имя ошибки, без telegramId и
// текстов (ERR-07).

const ADMIN = 424_242_007;
const OTHER = 1001;
const GROUP = -100_123;
const TOKEN = '123456:AAH-secret_token';
const BOT_INFO: UserFromGetMe = {
  id: 7_350_009_000,
  is_bot: true,
  first_name: 'Open School',
  username: 'open_school_test_bot',
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
};

const USAGE =
  'Использование: /log_level <уровень>\n\nДоступные уровни: debug, info, warn, error, all';

/** Логгер, который помнит записи и смены уровня. */
class RecordingLogger implements Logger {
  readonly records: unknown[][] = [];
  readonly levels: LogLevel[] = [];

  debug(...args: unknown[]): void {
    this.records.push(['debug', ...args]);
  }
  info(...args: unknown[]): void {
    this.records.push(['info', ...args]);
  }
  warn(...args: unknown[]): void {
    this.records.push(['warn', ...args]);
  }
  error(...args: unknown[]): void {
    this.records.push(['error', ...args]);
  }
  setLogLevel(level: LogLevel): void {
    this.levels.push(level);
  }
  getLogLevel(): LogLevel {
    return LogLevel.INFO;
  }
  setSourceLevel(): void {}
}

/** Бот grammy на подставном порту, обработчик установлен; всё, что дошло дальше, — в `reached`. */
function rig() {
  const api = new MemoryBotApi();
  const logger = new RecordingLogger();
  const reached: string[] = [];
  const bot = new Bot<BotContext>('1:TEST', { botInfo: BOT_INFO });
  const methods = api as unknown as Record<
    string,
    ((payload: unknown) => Promise<unknown>) | undefined
  >;
  bot.api.config.use((_prev, method, payload) => {
    const call = methods[method];
    if (typeof call !== 'function') throw new Error(`нет метода ${method}`);
    return call.call(api, payload) as never;
  });
  new LogLevelCommand({ adminTelegramIds: [ADMIN], logger }).install(bot);
  bot.use((ctx, next) => {
    reached.push(ctx.message?.text ?? '');
    return next();
  });
  const updates = new TestUpdates();
  const handle = (update: unknown) => bot.handleUpdate(update as Update);
  return { api, logger, reached, updates, handle };
}

/** Тексты ответов боту в чат `chat`. */
const repliesTo = (api: MemoryBotApi, chat: number) =>
  api.chat(chat).map((line) => line.text);

/** Всё, что ушло в лог, одной строкой. */
const logged = (logger: RecordingLogger) => JSON.stringify(logger.records);

describe('LogLevelCommand: админ', () => {
  test('без аргумента — инструкция, уровень не тронут', async () => {
    const { api, logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level'));

    expect(repliesTo(api, ADMIN)).toEqual([USAGE]);
    expect(logger.levels).toEqual([]);
  });

  test('с уровнем — уровень изменён, ответ «✅ Уровень логирования изменён на: debug»', async () => {
    const { api, logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level debug'));

    expect(logger.levels).toEqual([LogLevel.DEBUG]);
    expect(repliesTo(api, ADMIN)).toEqual([
      '✅ Уровень логирования изменён на: debug',
    ]);
  });

  test('«all» — уровень debug; «WARN» — без учёта регистра', async () => {
    const { logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level all'));
    await handle(updates.text(ADMIN, '/log_level WARN'));

    expect(logger.levels).toEqual([LogLevel.DEBUG, LogLevel.WARN]);
  });

  test('/log_level@бот — как /log_level', async () => {
    const { logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level@open_school_test_bot info'));

    expect(logger.levels).toEqual([LogLevel.INFO]);
  });

  test('неизвестный уровень — ответ со списком уровней, уровень не тронут', async () => {
    const { api, logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level bogus'));

    expect(repliesTo(api, ADMIN)).toEqual([
      'Неизвестный уровень: "bogus". Доступные: debug, info, warn, error, all',
    ]);
    expect(logger.levels).toEqual([]);
  });

  test.each(['constructor', '__proto__', 'toString'])(
    'имя прототипа %s — неизвестный уровень, уровень не тронут',
    async (name) => {
      const { api, logger, updates, handle } = rig();

      await handle(updates.text(ADMIN, `/log_level ${name}`));

      expect(repliesTo(api, ADMIN)).toEqual([
        `Неизвестный уровень: "${name}". Доступные: debug, info, warn, error, all`,
      ]);
      expect(logger.levels).toEqual([]);
    },
  );

  test('ответы — простой текст: ни parse_mode, ни сущностей', async () => {
    const { api, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level'));
    await handle(updates.text(ADMIN, '/log_level bogus'));
    await handle(updates.text(ADMIN, '/log_level debug'));

    const sent = api.journal.filter((call) => call.method === 'sendMessage');
    expect(sent).toHaveLength(3);
    for (const call of sent) {
      expect(call.params).not.toHaveProperty('parse_mode');
      expect(call.params).not.toHaveProperty('entities');
    }
  });

  test('лог без данных: уровень есть, telegramId админа и введённого текста нет', async () => {
    const { logger, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/log_level warn'));
    await handle(updates.text(ADMIN, '/log_level bogus'));

    const dump = logged(logger);
    expect(dump).not.toContain(String(ADMIN));
    expect(dump).not.toContain('bogus');
  });
});

describe('LogLevelCommand: не админ и не личный чат', () => {
  test('не админ — тишина: ни ответа, ни смены уровня, команда не идёт дальше', async () => {
    const { api, logger, reached, updates, handle } = rig();

    await handle(updates.text(OTHER, '/log_level debug'));
    await handle(updates.text(OTHER, '/log_level'));

    expect(api.journal).toEqual([]);
    expect(logger.levels).toEqual([]);
    expect(reached).toEqual([]);
    expect(logged(logger)).not.toContain(String(OTHER));
  });

  test('админ в группе — игнор: ни ответа, ни смены уровня', async () => {
    const { api, logger, updates, handle } = rig();

    await handle(updates.groupText(GROUP, ADMIN, '/log_level debug'));

    expect(api.journal).toEqual([]);
    expect(logger.levels).toEqual([]);
  });

  test('прочие команды и текст идут дальше по цепочке', async () => {
    const { api, reached, updates, handle } = rig();

    await handle(updates.text(ADMIN, '/start'));
    await handle(updates.text(ADMIN, 'привет'));
    await handle(updates.text(ADMIN, '/log_levels'));

    expect(reached).toEqual(['/start', 'привет', '/log_levels']);
    expect(api.journal).toEqual([]);
  });
});

describe('LogLevelCommand: сбой отправки', () => {
  test('ответ не ушёл — не бросает, в лог имя ошибки без текста (адрес Bot API несёт токен)', async () => {
    const { api, logger, updates, handle } = rig();
    api.throwNext(
      new TypeError(`https://api.telegram.org/bot${TOKEN}/sendMessage`),
    );

    await handle(updates.text(ADMIN, '/log_level debug'));

    const dump = logged(logger);
    expect(dump).toContain('TypeError');
    expect(dump).not.toContain(TOKEN);
    expect(dump).not.toContain(String(ADMIN));
  });
});
