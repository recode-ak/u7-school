import type { UserPublicView } from '@u7-scl/domain/user/contract';
import type { PersonVo } from '@u7-scl/ui';

/**
 * Человек для строк экранов и уведомлений: из записи идут только поля показа.
 * Telegram-идентификатор, роли и признак личного канала не идут никуда.
 *
 * @see ./profile-person.test.ts
 */
export class ProfilePerson {
  private constructor() {}

  /** Поля показа записи человека; необязательные — только если они есть. */
  static of(user: UserPublicView): PersonVo {
    return {
      uuid: user.uuid,
      name: user.name,
      ...(user.nick === undefined ? {} : { nick: user.nick }),
      ...(user.nameSource === undefined ? {} : { nameSource: user.nameSource }),
    };
  }
}
