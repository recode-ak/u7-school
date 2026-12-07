import type { Context } from 'grammy';

/**
 * Контекст Grammy-бота.
 *
 * Grammy-session удалены: `ctx.session` никем не читается, а состояние
 * беседы живёт в снимке `dmg-ui`.
 */
export type BotContext = Context;
