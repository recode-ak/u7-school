import { Bot } from 'grammy';
import type { BotContext } from './context';

/**
 * Фабрика создания Grammy-бота.
 *
 * @param token — Telegram Bot API токен.
 *               Для основного бота — BOT_TOKEN.
 *               Для TelegramLogger — LOGGER_BOT_TOKEN.
 *
 * Сессии Grammy не используются: Grammy-слой — чистый адаптер апдейтов.
 */
export function createBot(token: string) {
  return new Bot<BotContext>(token);
}
