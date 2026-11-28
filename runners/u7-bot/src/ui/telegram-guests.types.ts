import type { U7CallerResolver } from '@u7-scl/assembly';
import type { Identified } from 'dmg-core';
import type { ApiApp } from 'dmg-core/app';
import type { ServerContext } from 'dmg-ui/server';

export type TelegramGuestsSpec = {
  readonly api: Pick<ApiApp<Identified>, 'dispatch'>;
  readonly callers: Pick<U7CallerResolver, 'resolve' | 'resolveByTelegramId'>;
  /** Бот регистрирует гостей от имени админа: политика UC не ослабляется. */
  readonly botAdminUuid: string;
  readonly channel: string;
  readonly logger: ServerContext['logger'];
  /** Handle группы сообщества (`String(id)`): из неё регистрируются вступившие и добавившие бота. */
  readonly community: string;
  /** Handle группы студентов школы (`String(id)`): из неё регистрируется только вступивший. */
  readonly studentGroup?: string;
  /** id бота проекта: `my_chat_member` читается только про него. */
  readonly bot: number;
};

/** Отправитель из сырого апдейта: только поля, нужные регистрации. */
export type GuestSender = {
  readonly id: number;
  readonly name: string;
  readonly username?: string;
};
