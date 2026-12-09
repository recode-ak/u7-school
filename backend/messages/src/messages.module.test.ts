import { describe, expect, it } from 'bun:test';
import {
  GetMessageUcDef,
  SendMessageUcDef,
} from '@u7-scl/domain/messages/contract';
import { GetUserUcDef, UserModuleDef } from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { type Identified, ok, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  StubFacade,
  TEST_TRACE,
  testAppContext,
} from 'dmg-core/testing';
import { IDS, TEXT } from './message/message.fixture';
import { MessageRepoFake } from './message/message.repo.fake';
import { createMessagesModule } from './messages.module';

const as = (uuid: string) => new UserCaller<Identified>({ uuid });

describe('createMessagesModule', () => {
  it('smoke: sendMessage через модуль пишет сообщение, getMessage отдаёт его адресату', async () => {
    const { app } = testAppContext();
    const user = new StubFacade(UserModuleDef).answer(
      GetUserUcDef,
      ({ uuid }) => ok(userSubject({ uuid, roles: ['SUBSCRIBER'] }).view()),
    );
    const module = createMessagesModule({
      app,
      facades: new ModuleFacades([user]),
      messages: new MessageRepoFake(),
    });

    const sent = expectOk(
      await module.dispatch(
        SendMessageUcDef.command({ toUserId: IDS.bob, text: TEXT }),
        as(IDS.alice),
        TEST_TRACE,
      ),
    );
    const got = expectOk(
      await module.dispatch(
        GetMessageUcDef.command({ messageId: sent.messageId }),
        as(IDS.bob),
        TEST_TRACE,
      ),
    );

    expect(got).toMatchObject({
      messageId: sent.messageId,
      fromUserId: IDS.alice,
      toUserId: IDS.bob,
      text: TEXT,
    });
  });
});
