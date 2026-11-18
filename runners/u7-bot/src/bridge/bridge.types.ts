import type { Logger } from '@u7-scl/core/shared';
import type { BotTransport } from '../infra/bot-transport';
import type { LegacyCommandInterceptor } from '../infra/legacy-bot-routes.types';
import type { OpenSchoolBot } from '../ui/bot/open-school-bot';
import type { OpenSchoolBotSpec } from '../ui/bot/open-school-bot.types';
import type { Handoffs } from './handoffs';

// Типы моста перехода: бот на двух механизмах UI.

/** Чей апдейт: старого механизма (`BotTransport`) или беседы `dmg-ui`. */
export type UpdateOwner = 'legacy' | 'openSchool';

/** Отложенная передача собеседника другому механизму: в беседу или на экран старого по коду. */
export type Handoff =
  | { readonly to: 'openSchool' }
  | { readonly to: 'legacy'; readonly code: string };

/** Диалоги старых сессий: по ним текст и вложение отдаются владельцу живого экрана. */
export type BridgeDialogs = Pick<BotTransport, 'dialogOf'>;

export type BotDispatcherSpec = {
  readonly legacy: Pick<BotTransport, 'dialogOf' | 'open'>;
  readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter'>;
  readonly handoffs: Handoffs;
  /** Handle группы сообщества (`String(id)`): её участники идут беседе `dmg-ui`. */
  readonly communityChat: string;
  readonly logger: OpenSchoolBotSpec['logger'];
  /** Подмена личности dev-режима; нет — апдейт как есть. */
  readonly substitute?: (update: unknown) => unknown;
};

/** Диспетчер сборки моста: передачи сборка даёт свои. */
export type SchoolBridgeDispatcherSpec = Omit<BotDispatcherSpec, 'handoffs'>;

/** Установка моста в бота: ветки приёма и журнал; личность dev-режима — через `devPanel`. */
export type SchoolBridgeInstallSpec = {
  readonly legacy: BotTransport;
  readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter'>;
  /** Handle группы сообщества (`String(id)`). */
  readonly communityChat: string;
  readonly logger: OpenSchoolBotSpec['logger'];
  /** Журнал маршрутов старого механизма (другой тип логгера); нет — консоль. */
  readonly routesLogger?: Logger;
  readonly devPanel?: LegacyCommandInterceptor & {
    substitute(update: unknown): unknown;
  };
};
