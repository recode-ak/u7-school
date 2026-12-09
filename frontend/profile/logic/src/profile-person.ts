import type { UserView } from '@u7-scl/domain/user/contract';
import type { PersonVo } from '@u7-scl/ui';

/**
 * Человек для экрана и уведомления профиля: из записи идут только поля показа
 * и признак личного канала. Telegram-идентификатор и роли не идут никуда.
 *
 * @see ./profile-person.test.ts
 */
export class ProfilePerson {
  private constructor() {}

  /** Поля показа записи человека; необязательные — только если они есть. */
  static of(user: UserView): PersonVo {
    return {
      uuid: user.uuid,
      name: user.name,
      ...(user.nick === undefined ? {} : { nick: user.nick }),
      ...(user.nameSource === undefined ? {} : { nameSource: user.nameSource }),
      ...(user.directChannel === undefined
        ? {}
        : { directChannel: user.directChannel }),
    };
  }
}
