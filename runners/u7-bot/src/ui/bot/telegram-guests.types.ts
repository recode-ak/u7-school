import type { U7CallerResolver } from '@u7-scl/app';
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
};

/** Отправитель из сырого апдейта: только поля, нужные регистрации. */
export type GuestSender = {
  readonly id: number;
  readonly name: string;
  readonly username?: string;
};
