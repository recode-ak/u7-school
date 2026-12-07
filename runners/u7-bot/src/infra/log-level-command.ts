import { parseLogLevel } from '@u7-scl/assembly';
import type { Bot } from 'grammy';
import type { BotContext } from '../context';
import type { LogLevelCommandSpec } from './log-level-command.types';

const USAGE =
  'Использование: /log_level <уровень>\n\nДоступные уровни: debug, info, warn, error, all';

/**
 * Админ-команда `/log_level <уровень>` — меняет уровень логирования на лету.
 * Обработчик ставится до диспетчера моста: команда не доходит ни до беседы,
 * ни до старого механизма. Отвечает только администратору из
 * `adminTelegramIds` в личном чате; не-админу — молчание, команда дальше не
 * идёт. Ответ — простой текст без `parse_mode`; в лог — уровень и имя ошибки,
 * без telegramId и введённого текста (ERR-07).
 */
export class LogLevelCommand {
  constructor(private readonly spec: LogLevelCommandSpec) {}

  install(bot: Bot<BotContext>): void {
    bot.command('log_level', async (ctx, next) => {
      if (ctx.chat.type !== 'private') return next();
      const sender = ctx.from?.id;
      if (
        sender === undefined ||
        !this.spec.adminTelegramIds.includes(sender)
      ) {
        return;
      }
      await this.reply(ctx, this.answer(ctx.match.trim()));
    });
  }

  /** Меняет уровень по тексту аргумента и возвращает ответ человеку. */
  private answer(args: string): string {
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

  /** Отправляет ответ; сбой порта не бросается, в лог — только имя ошибки (в тексте адрес Bot API с токеном). */
  private async reply(ctx: BotContext, text: string): Promise<void> {
    try {
      await ctx.reply(text);
    } catch (error) {
      this.spec.logger.warn('log_level', 'ответ не отправлен', {
        name: error instanceof Error ? error.name : typeof error,
      });
    }
  }
}
