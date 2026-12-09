import { ProfileMessageSentScreenDef, ProfileReplyScreenDef } from '@u7-scl/ui';
import type { DomainError, Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { DirectChannelGate } from '../direct-channel-gate';
import { MessageRecipient } from '../message-recipient';
import type { ProfileFacts } from '../profile-facts.types';

type Screen = typeof ProfileReplyScreenDef;

/**
 * Код формы «Ответить»: как «Написать», но ответ несёт `replyTo` — сообщение,
 * на которое отвечают. Отказ «адресат закрыл бота» перехвачен: тот же адрес с
 * обоими параметрами, экран перечитывается.
 *
 * @see ./profile-reply.scode.test.ts
 */
export class ProfileReplyScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    send: {
      command: ({ params, input }) => ({
        toUserId: params.toUserId,
        text: input.text,
        replyTo: params.replyTo,
      }),
      done: ({ params }) =>
        ProfileMessageSentScreenDef.at({ toUserId: params.toUserId }),
      caught: ({ params }) => ProfileReplyScreenDef.at(params),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    send: ({ data }) => DirectChannelGate.of(data.person).availability(),
  };

  constructor(private readonly facts: ProfileFacts) {
    super();
  }

  override load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    return MessageRecipient.load(read, params.toUserId, this.facts);
  }
}
