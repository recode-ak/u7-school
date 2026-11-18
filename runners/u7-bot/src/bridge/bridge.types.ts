import type { BotTransport } from '../infra/bot-transport';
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
  readonly logger: OpenSchoolBotSpec['logger'];
  /** Подмена личности dev-режима; нет — апдейт как есть. */
  readonly substitute?: (update: unknown) => unknown;
};

/** Диспетчер сборки моста: передачи сборка даёт свои. */
export type SchoolBridgeDispatcherSpec = Omit<BotDispatcherSpec, 'handoffs'>;
