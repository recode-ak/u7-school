import { GrammyError, HttpError, InlineKeyboard } from 'grammy';
import type { MovedBot } from './moved-bot';
import type { MovedSender, SendOutcome } from './moved-broadcast.types';
import type { MovedMessageApi } from './telegram-moved-sender.types';

/**
 * Отправка рассылки через Bot API старого бота: сообщение `MovedBot.announcement`,
 * отказ Telegram → исход для `MovedBroadcast`. 403 — заблокировал бота, удалён
 * или не писал ему; сбой сети и 5xx — повтор; описание ошибки сети не
 * читается (в нём адрес с токеном).
 */
export class TelegramMovedSender implements MovedSender {
  /** Пауза перед повтором при сбое сети и 5xx Telegram. */
  static readonly TRANSIENT_RETRY_SECONDS = 5;

  constructor(
    private readonly api: MovedMessageApi,
    private readonly moved: MovedBot,
  ) {}

  async send(chatId: number): Promise<SendOutcome> {
    const { text, button } = this.moved.announcement(chatId);
    try {
      await this.api.sendMessage(chatId, text, {
        reply_markup: new InlineKeyboard().url(button.text, button.url),
      });
      return { kind: 'sent' };
    } catch (error) {
      const transient = {
        kind: 'retry',
        after: TelegramMovedSender.TRANSIENT_RETRY_SECONDS,
      } as const;
      if (error instanceof HttpError) return transient;
      if (!(error instanceof GrammyError)) {
        return { kind: 'failed', reason: 'ошибка транспорта' };
      }
      if (error.error_code >= 500) return transient;
      if (error.error_code === 403) return { kind: 'blocked' };
      const after = error.parameters.retry_after;
      if (error.error_code === 429 && after !== undefined) {
        return { kind: 'retry', after };
      }
      return {
        kind: 'failed',
        reason: `${error.error_code} ${error.description}`,
      };
    }
  }
}
