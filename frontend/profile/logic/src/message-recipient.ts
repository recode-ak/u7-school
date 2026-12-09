import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import type { ProfileMessageScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import type { RecipientRead } from './message-recipient.types';
import type { ProfileFacts } from './profile-facts.types';
import { ProfilePerson } from './profile-person';

/**
 * Адресат формы сообщения: запись человека читается один раз по `toUserId` из
 * адреса. Адрес недоверенный, экрана без адресата нет — отказ чтения
 * возвращается как есть.
 *
 * @see ./message-recipient.test.ts
 */
export class MessageRecipient {
  private constructor() {}

  /** Данные формы: человек для экрана и группа сообщества сборки. */
  static async load(
    read: RecipientRead,
    toUserId: string,
    facts: ProfileFacts,
  ): Promise<Result<DataOf<typeof ProfileMessageScreenDef>, DomainError>> {
    const user = await read(GetUserUcDef, { uuid: toUserId });
    if (!user.ok) return user;
    return ok({
      person: ProfilePerson.of(user.value),
      communityUrl: facts.communityUrl,
    });
  }
}
