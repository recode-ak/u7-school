import { beforeEach, describe, expect, it } from 'bun:test';
import { MessagesModuleDef } from '@u7-scl/domain/messages';
import { type Identified, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectErr,
  expectOk,
  TEST_TRACE,
  testAppContext,
} from 'dmg-core/testing';
import { IDS, message, TEXT } from '../message.fixture';
import { MessageRepoFake } from '../message.repo.fake';
import { GetMessageUc } from './get-message.uc';

const as = (uuid: string) => new UserCaller<Identified>({ uuid });

const REPLY_TO = '88888888-8888-4888-8888-888888888888';
const stored = message({ replyTo: REPLY_TO });

let messages: MessageRepoFake;

beforeEach(() => {
  messages = new MessageRepoFake().seed(stored);
});

const get = (caller: string, messageId: string) => {
  const { app } = testAppContext();
  return new GetMessageUc(
    { app, facades: new ModuleFacades(), messages },
    MessagesModuleDef,
  ).handle({ messageId }, as(caller), TEST_TRACE);
};

describe('GetMessageUc', () => {
  it('адресат получает все поля вида; служебных version и updatedAt нет', async () => {
    const view = expectOk(await get(IDS.bob, stored.uuid));

    expect(view).toStrictEqual({
      messageId: stored.uuid,
      fromUserId: IDS.alice,
      toUserId: IDS.bob,
      text: TEXT,
      replyTo: REPLY_TO,
      createdAt: stored.createdAt,
    });
  });

  it('посторонний — ACCESS_DENIED', async () => {
    expectErr(await get(IDS.carol, stored.uuid), 'ACCESS_DENIED');
  });

  it('неизвестный id — MESSAGE_NOT_FOUND (not_found) с payload', async () => {
    const missing = '99999999-9999-4999-8999-999999999999';

    const error = expectErr(await get(IDS.bob, missing), 'MESSAGE_NOT_FOUND');

    expect(error.kind).toBe('not_found');
    expect(error.payload).toEqual({ messageId: missing });
  });
});
