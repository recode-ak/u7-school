import { describe, expect, test } from 'bun:test';
import { type Logger, LogLevel } from '@u7-scl/assembly';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { LogLevelCommand } from './log-level-command';

// Админ-команда `/log_level <уровень>` — меняет уровень логирования на лету.
// Класс разбирает готовый апдейт (диспетчер отдаёт ему апдейт после подмены
// dev, автор — из него): `matches` — апдейт её команда, `answer` — ответ
// админу. Не админу — тишина (`undefined`), команда дальше не идёт. Ответ —
// простой текст; в лог — уровень, без telegramId и введённого текста (ERR-07).
// Отправка ответа — порт диспетчера, здесь её нет.

const ADMIN = 424_242_007;
const OTHER = 1001;
const GROUP = -100_123;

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

const updates = new TestUpdates();

const rig = () => {
  const logger = new RecordingLogger();
  const command = new LogLevelCommand({ adminTelegramIds: [ADMIN], logger });
  return { logger, command };
};

/** Всё, что ушло в лог, одной строкой. */
const logged = (logger: RecordingLogger) => JSON.stringify(logger.records);

describe('LogLevelCommand.matches: чья команда', () => {
  test.each([
    '/log_level',
    '/log_level debug',
    '/log_level@open_school_test_bot info',
    '/log_level    warn',
  ])('«%s» в личном чате — команда', (text) => {
    const { command } = rig();

    expect(command.matches(updates.text(ADMIN, text))).toBe(true);
    expect(command.matches(updates.text(OTHER, text))).toBe(true);
  });

  test.each([
    '/start',
    'привет',
    '/log_levels',
    '/log_level_x debug',
    'log_level debug',
    '/loglevel debug',
  ])('«%s» — не команда: идёт дальше', (text) => {
    const { command } = rig();

    expect(command.matches(updates.text(ADMIN, text))).toBe(false);
  });

  test('в группе — не команда, даже админа', () => {
    const { command } = rig();

    expect(
      command.matches(updates.groupText(GROUP, ADMIN, '/log_level debug')),
    ).toBe(false);
  });

  test('нажатие, участники группы, не апдейт — не команда, не бросает', () => {
    const { command } = rig();
    const others: unknown[] = [
      updates.press(ADMIN, 'log_level', 1),
      updates.joined(GROUP, ADMIN, ADMIN),
      updates.joinRequest(GROUP, ADMIN),
      null,
      undefined,
      'апдейт',
      42,
      {},
    ];

    expect(others.map((update) => command.matches(update))).toEqual(
      others.map(() => false),
    );
  });
});

describe('LogLevelCommand.answer: админ', () => {
  test('без аргумента — инструкция, уровень не тронут', () => {
    const { command, logger } = rig();

    expect(command.answer(updates.text(ADMIN, '/log_level'))).toBe(USAGE);
    expect(logger.levels).toEqual([]);
  });

  test('с уровнем — уровень изменён, ответ «✅ Уровень логирования изменён на: debug»', () => {
    const { command, logger } = rig();

    const answer = command.answer(updates.text(ADMIN, '/log_level debug'));

    expect(logger.levels).toEqual([LogLevel.DEBUG]);
    expect(answer).toBe('✅ Уровень логирования изменён на: debug');
  });

  test('«all» — уровень debug; «WARN» — без учёта регистра', () => {
    const { command, logger } = rig();

    command.answer(updates.text(ADMIN, '/log_level all'));
    command.answer(updates.text(ADMIN, '/log_level WARN'));

    expect(logger.levels).toEqual([LogLevel.DEBUG, LogLevel.WARN]);
  });

  test('/log_level@бот — как /log_level', () => {
    const { command, logger } = rig();

    command.answer(updates.text(ADMIN, '/log_level@open_school_test_bot info'));

    expect(logger.levels).toEqual([LogLevel.INFO]);
  });

  test('неизвестный уровень — ответ со списком уровней, уровень не тронут', () => {
    const { command, logger } = rig();

    const answer = command.answer(updates.text(ADMIN, '/log_level bogus'));

    expect(answer).toBe(
      'Неизвестный уровень: "bogus". Доступные: debug, info, warn, error, all',
    );
    expect(logger.levels).toEqual([]);
  });

  test.each(['constructor', '__proto__', 'toString'])(
    'имя прототипа %s — неизвестный уровень, уровень не тронут',
    (name) => {
      const { command, logger } = rig();

      const answer = command.answer(updates.text(ADMIN, `/log_level ${name}`));

      expect(answer).toBe(
        `Неизвестный уровень: "${name}". Доступные: debug, info, warn, error, all`,
      );
      expect(logger.levels).toEqual([]);
    },
  );

  test('лог без данных: уровень есть, telegramId админа и введённого текста нет', () => {
    const { command, logger } = rig();

    command.answer(updates.text(ADMIN, '/log_level warn'));
    command.answer(updates.text(ADMIN, '/log_level bogus'));

    const dump = logged(logger);
    expect(dump).toContain('warn');
    expect(dump).not.toContain(String(ADMIN));
    expect(dump).not.toContain('bogus');
  });
});

describe('LogLevelCommand.answer: не админ', () => {
  test('тишина: ни ответа, ни смены уровня, ни следа в логе', () => {
    const { command, logger } = rig();

    expect(
      command.answer(updates.text(OTHER, '/log_level debug')),
    ).toBeUndefined();
    expect(command.answer(updates.text(OTHER, '/log_level'))).toBeUndefined();

    expect(logger.levels).toEqual([]);
    expect(logger.records).toEqual([]);
  });

  test('автор — from апдейта, а не чат: подменённый апдейт решает, кто админ', () => {
    const { command, logger } = rig();
    const text = updates.text(OTHER, '/log_level debug');
    const asAdmin = {
      ...text,
      message: { ...text.message, from: { ...text.message.from, id: ADMIN } },
    };
    const asOther = {
      ...updates.text(ADMIN, '/log_level debug'),
    };
    asOther.message = {
      ...asOther.message,
      from: { ...asOther.message.from, id: OTHER },
    };

    expect(command.answer(asOther)).toBeUndefined();
    expect(command.answer(asAdmin)).toBe(
      '✅ Уровень логирования изменён на: debug',
    );
    expect(logger.levels).toEqual([LogLevel.DEBUG]);
  });

  test('список админов пуст — никто не отвечает', () => {
    const logger = new RecordingLogger();
    const command = new LogLevelCommand({ adminTelegramIds: [], logger });

    expect(
      command.answer(updates.text(ADMIN, '/log_level debug')),
    ).toBeUndefined();
    expect(logger.levels).toEqual([]);
  });
});
