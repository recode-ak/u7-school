import {
  ProfileMessageScreenDef,
  ProfileMessageSentScreenDef,
} from '@u7-scl/ui';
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

type Screen = typeof ProfileMessageScreenDef;

/**
 * Код формы «Написать»: адресат читается по адресу, признак личного канала
 * решает `DirectChannelGate`. Отказ домена «адресат закрыл бота» перехвачен:
 * экран перечитывается и показывает причину.
 *
 * @see ./profile-message.scode.test.ts
 */
export class ProfileMessageScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    send: {
      command: ({ params, input }) => ({
        toUserId: params.toUserId,
        text: input.text,
      }),
      done: ({ params }) =>
        ProfileMessageSentScreenDef.at({ toUserId: params.toUserId }),
      caught: ({ params }) => ProfileMessageScreenDef.at(params),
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
