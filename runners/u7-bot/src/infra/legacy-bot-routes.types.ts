import type { Logger } from '@u7-scl/core/shared';
import type { Composer } from 'grammy';
import type { BotContext } from '../context';
import type { BotTransport } from './bot-transport';

/** Перехватчик команд dev-режима (`/persona` и подмена автора) на личных чатах. */
export type LegacyCommandInterceptor = {
  installCommandInterceptor(bot: Composer<BotContext>): void;
};

export type LegacyBotRoutesSpec = {
  readonly transport: BotTransport;
  readonly logger: Logger;
  /** Панель подмены личности dev-режима; нет — без перехвата `/persona`. */
  readonly devPanel?: LegacyCommandInterceptor;
};
