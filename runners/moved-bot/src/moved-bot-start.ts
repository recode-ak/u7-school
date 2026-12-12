import { GrammyError } from 'grammy';
import type { MovedBotEnv, MovedBotTokens } from './moved-bot-start.types';

/**
 * Старт процесса старого бота: токены из окружения и причины отказа для лога.
 * Отдельно от `main.ts`, чтобы предохранители были под тестом.
 */
export class MovedBotStart {
  constructor(private readonly env: MovedBotEnv) {}

  /**
   * Токены из `OLD_BOT_TOKEN` и `BOT_TOKEN`. Совпадение — отказ: polling на
   * токене нового бота снял бы его вебхук, и основной бот оглох бы.
   */
  tokens(): MovedBotTokens {
    const old = this.env.OLD_BOT_TOKEN;
    const next = this.env.BOT_TOKEN;
    if (!old || !next) {
      throw new Error('OLD_BOT_TOKEN и BOT_TOKEN обязательны');
    }
    if (old === next) {
      throw new Error(
        'OLD_BOT_TOKEN совпадает с BOT_TOKEN — нужен токен старого бота',
      );
    }
    return { old, next };
  }

  /**
   * Причина отказа для лога: код и описание Telegram. Сбой сети — без текста
   * исходной ошибки: в нём адрес запроса с токеном.
   */
  failure(error: unknown): string {
    return error instanceof GrammyError
      ? `${error.error_code} ${error.description}`
      : 'ошибка транспорта';
  }
}
