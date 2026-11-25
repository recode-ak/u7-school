import type { Bot } from 'grammy';
import type { BotContext } from '../context';
import { serializeError } from '../shared/serialize-error';
import type { LegacyBotRoutesSpec } from './legacy-bot-routes.types';

/**
 * Маршруты grammy старого механизма: личные чаты — в `BotTransport` через
 * обработчик ошибок и перехватчик dev, события групп — с исходного бота,
 * глобальный `catch`. Одни для бота и его тестовых сборок.
 */
export class LegacyBotRoutes {
  constructor(private readonly spec: LegacyBotRoutesSpec) {}

  install(bot: Bot<BotContext>): void {
    const { transport, logger, devPanel } = this.spec;

    // ══ Приватные чаты — через filter ══
    const privateBot = bot.filter((ctx) => ctx.chat?.type === 'private');

    // ══ Обработчик ошибок — только для приватных обработчиков ══
    privateBot.use(async (ctx, next) => {
      try {
        await next();
      } catch (err) {
        logger.error('bot', 'Непредвиденная ошибка в обработчике', {
          ...serializeError(err),
          updateId: ctx.update.update_id,
        });
        await ctx
          .reply('Произошла внутренняя ошибка. Попробуйте позже.')
          .catch(() => {});
      }
    });

    // ══ Регистрация обработчиков: единый message:text + callback ══
    // Слэш-команды перехватываются транспортом по `/`-префиксу и
    // уходят трёхуровневым pipe uiApp: /start — uiApp напрямую (гость →
    // welcome из menuButtons), прочее — pipe контроллеров (активный первым)
    // → дефолты u7 (help/cancel/unknown). /log_level — app-контроллер.
    // Поимённой grammy-регистрации команд нет.
    // ══ Dev-режим: перехват /persona + подмена автора ДО транспорта ══
    // Вся логика — внутри панели (scripts/dev-persona.ts): команда
    // переключает персону и в домен не уходит.
    devPanel?.installCommandInterceptor(privateBot);

    privateBot.on('callback_query:data', (ctx) =>
      transport.handleCallback(ctx),
    );
    privateBot.on('message:text', (ctx) => transport.handleMessage(ctx));

    // ══ События групп: вход/выход участников и членство бота (Q-01/Q-02) ══
    // Приходят из групп — регистрация на исходный bot, не на privateBot.
    bot.on('chat_member', (ctx) => transport.handleChatMember(ctx));
    bot.on('my_chat_member', (ctx) => transport.handleMyChatMember(ctx));

    // ══ Глобальный catch — на исходный бот (ловит ошибки из всех веток) ══
    bot.catch((err) => {
      logger.error('bot', 'Необработанная ошибка бота', { error: String(err) });
    });
  }
}
