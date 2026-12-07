import { parseLogLevel } from '@u7-scl/assembly';
import * as v from 'valibot';
import type { LogLevelCommandSpec } from './log-level-command.types';

const USAGE =
  'Использование: /log_level <уровень>\n\nДоступные уровни: debug, info, warn, error, all';

/** Личный текст `/log_level` или `/log_level@бот` с необязательными аргументами. */
const COMMAND = /^\/log_level(?:@\S+)?(?:\s+([\s\S]*))?$/;

/** Личное текстовое сообщение: автор и текст. */
const COMMAND_UPDATE_SCHEMA = v.looseObject({
  message: v.looseObject({
    chat: v.looseObject({ type: v.string() }),
    from: v.looseObject({ id: v.number() }),
    text: v.string(),
  }),
});

/**
 * Админ-команда `/log_level <уровень>` — меняет уровень логирования на лету.
 * Разбирает готовый апдейт (после подмены dev, автор — из него): `matches` —
 * его ли это команда, `answer` — ответ админу из `adminTelegramIds`. Не
 * админу — тишина (`undefined`). Отправку ответа делает вызывающий. В лог —
 * уровень, без telegramId и введённого текста (ERR-07).
 */
export class LogLevelCommand {
  constructor(private readonly spec: LogLevelCommandSpec) {}

  matches(update: unknown): boolean {
    return this.parse(update) !== undefined;
  }

  answer(update: unknown): string | undefined {
    const parsed = this.parse(update);
    if (parsed === undefined) return undefined;
    if (!this.spec.adminTelegramIds.includes(parsed.sender)) return undefined;
    return this.apply(parsed.args);
  }

  private parse(
    update: unknown,
  ): { readonly sender: number; readonly args: string } | undefined {
    const parsed = v.safeParse(COMMAND_UPDATE_SCHEMA, update);
    if (!parsed.success) return undefined;
    const { chat, from, text } = parsed.output.message;
    if (chat.type !== 'private') return undefined;
    const match = COMMAND.exec(text);
    if (match === null) return undefined;
    return { sender: from.id, args: (match[1] ?? '').trim() };
  }

  /** Меняет уровень по тексту аргумента и возвращает ответ человеку. */
  private apply(args: string): string {
    if (args === '') return USAGE;
    const level = parseLogLevel(args);
    if (level === undefined) {
      return `Неизвестный уровень: "${args}". Доступные: debug, info, warn, error, all`;
    }
    this.spec.logger.setLogLevel(level);
    this.spec.logger.info('log_level', 'Уровень логирования изменён', {
      level: args.toLowerCase(),
    });
    return `✅ Уровень логирования изменён на: ${args}`;
  }
}
