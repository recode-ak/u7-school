import type { ServerContext } from 'dmg-ui/server';
import type { OpenSchoolBot } from './open-school-bot';

/** Панель dev-режима, как её видит диспетчер. */
export type UpdateDispatcherDev = {
  /** Ответ команды панели на апдейт; `null` — не команда панели. */
  command(update: unknown): string | null;
  /** Копия апдейта с автором и чатом текущей персоны. */
  substitute(update: unknown): unknown;
};

/** Админ-команда (`/log_level`), как её видит диспетчер. */
export type UpdateDispatcherAdmin = {
  matches(update: unknown): boolean;
  /** Ответ админу; `undefined` — тишина. */
  answer(update: unknown): string | undefined;
};

/** Состав `UpdateDispatcher`: беседа, группы школы, порты ответа и dev. */
export type UpdateDispatcherSpec = {
  readonly bot: Pick<OpenSchoolBot, 'receive'>;
  /** Handle группы сообщества (`String(chat.id)`). */
  readonly communityChat: string;
  /** Handle группы студентов. */
  readonly studentChat: string;
  /** Отправка простого текста в чат; сбой не должен ломать приём. */
  readonly reply: (chat: number, text: string) => Promise<void>;
  readonly logger: ServerContext['logger'];
  /** Только на стенде dev. */
  readonly dev?: UpdateDispatcherDev;
  readonly admin?: UpdateDispatcherAdmin;
};

/** Состав для `install`: `reply` строится из `bot.api.sendMessage` самим диспетчером. */
export type UpdateDispatcherInstallSpec = Omit<UpdateDispatcherSpec, 'reply'>;
