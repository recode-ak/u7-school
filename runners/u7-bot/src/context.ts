import type { Context } from 'grammy';

// Единый тип сессии старого механизма UI (владелец — BotTransport, не Grammy)
export type { BotSession } from './legacy-ui';

/**
 * Контекст Grammy-бота.
 *
 * Grammy-session удалены: сессиями BotSession владеет транспорт
 * (контракт «Диалог и Экран») — ctx.session никем не читается.
 */
export type BotContext = Context;
