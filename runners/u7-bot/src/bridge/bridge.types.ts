import type { Logger } from '@u7-scl/assembly';
import type { AddressJson } from 'dmg-ui';
import type { BotTransport } from '../infra/bot-transport';
import type { LegacyCommandInterceptor } from '../infra/legacy-bot-routes.types';
import type { OpenSchoolBot } from '../ui/open-school-bot';
import type { OpenSchoolBotSpec } from '../ui/open-school-bot.types';
import type { ChatWrites } from './chat-writes';
import type { Handoffs } from './handoffs';

// Типы моста перехода: бот на двух механизмах UI.

/** Чей апдейт: старого механизма (`BotTransport`) или беседы `dmg-ui`. */
export type UpdateOwner = 'legacy' | 'openSchool';

/**
 * Отложенная передача собеседника другому механизму: в беседу (с адресом
 * экрана или «в начало») или на экран старого по коду.
 */
export type Handoff =
  | { readonly to: 'openSchool'; readonly address?: AddressJson }
  | { readonly to: 'legacy'; readonly code: string };

/**
 * Код экрана старого по данным выхода; `undefined` — выход не принят
 * (данные не по схеме выхода экрана или не те, что код вставляет в строку).
 */
export type LegacyExitCode = (data: unknown) => string | undefined;

/** Диалоги старых сессий: по ним текст и вложение отдаются владельцу живого экрана. */
export type BridgeDialogs = Pick<BotTransport, 'dialogOf'>;

export type BotDispatcherSpec = {
  readonly legacy: Pick<BotTransport, 'dialogOf' | 'open'>;
  readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter' | 'open'>;
  readonly handoffs: Handoffs;
  /** Записи беседы в чаты собеседников: по ним якорь `hold` ставится, когда беседа показала экран. */
  readonly writes: Pick<ChatWrites, 'take'>;
  /** Handle группы сообщества (`String(id)`): её участники идут беседе `dmg-ui`. */
  readonly communityChat: string;
  /** Handle группы студентов школы (`String(id)`): её участники — тоже беседе. */
  readonly studentChat: string;
  readonly logger: OpenSchoolBotSpec['logger'];
  /** Подмена личности dev-режима; нет — апдейт как есть. */
  readonly substitute?: (update: unknown) => unknown;
};

/** Диспетчер сборки моста: передачи сборка даёт свои. */
export type TransitionBridgeDispatcherSpec = Omit<
  BotDispatcherSpec,
  'handoffs' | 'writes'
>;

/** Установка моста в бота: ветки приёма и журнал; личность dev-режима — через `devPanel`. */
export type TransitionBridgeInstallSpec = {
  readonly legacy: BotTransport;
  readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter' | 'open'>;
  /** Handle группы сообщества (`String(id)`). */
  readonly communityChat: string;
  /** Handle группы студентов школы (`String(id)`). */
  readonly studentChat: string;
  readonly logger: OpenSchoolBotSpec['logger'];
  /** Журнал маршрутов старого механизма (другой тип логгера); нет — консоль. */
  readonly routesLogger?: Logger;
  readonly devPanel?: LegacyCommandInterceptor & {
    substitute(update: unknown): unknown;
  };
};
