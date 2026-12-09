import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { type ProfileMessageSentScreenDef, ProfileScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';

type Screen = typeof ProfileMessageSentScreenDef;

/**
 * Код подтверждения отправки: после отправки человек видит, кому ушло
 * сообщение. «Назад» с экрана не ведёт в отправленную форму (D-DEBT-27).
 *
 * @see ./profile-message-sent.scode.test.ts
 */
export class ProfileMessageSentScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    profile: {
      done: ({ params }) => ProfileScreenDef.at({ userId: params.toUserId }),
    },
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const user = await read(GetUserUcDef, { uuid: params.toUserId });
    if (!user.ok) return user;
    return ok({ person: ProfilePerson.of(user.value) });
  }
}
