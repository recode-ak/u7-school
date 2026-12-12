import type { OpenSchoolCallerResolver } from '@o-scl/assembly';
import type { ServerContext } from 'dmg-ui/server';
import type { TelegramMessenger } from 'dmg-ui/tg-bot';
import type { SchoolOrganizers } from './school-organizers';

export type StudentGroupGuardSpec = {
  readonly callers: Pick<OpenSchoolCallerResolver, 'resolveByTelegramId'>;
  /** Операции группы (отклонить заявку, убрать участника) и личные сообщения. */
  readonly messenger: Pick<TelegramMessenger, 'notify' | 'community'>;
  /** Адресаты, когда добавивший неизвестен или ему не дошло. */
  readonly organizers: Pick<SchoolOrganizers, 'peers'>;
  /** Handle группы студентов (`String(id)`); сравнение точное. */
  readonly studentGroup: string;
  /** id бота проекта: эхо его собственных действий в группе не обрабатывается. */
  readonly bot: number;
  /** Канал приложения для следа чтения человека. */
  readonly channel: string;
  readonly logger: ServerContext['logger'];
};

/** Человек без аккаунта в группе студентов: имя и ник из апдейта, без `last_name`. */
export type GroupNewcomer = {
  readonly id: number;
  readonly firstName: string;
  readonly username?: string;
};
