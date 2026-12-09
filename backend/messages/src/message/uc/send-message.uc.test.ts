import { beforeEach, describe, expect, it } from 'bun:test';
import { MessageEvents, MessagesModuleDef } from '@u7-scl/domain/messages';
import {
  GetUserUcDef,
  UserErrors,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { err, type Identified, ok, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectErr,
  expectOk,
  StubFacade,
  TEST_TRACE,
  testAppContext,
} from 'dmg-core/testing';
import { IDS, message, T0, TEXT } from '../message.fixture';
import { MessageRepoFake } from '../message.repo.fake';
import { SendMessageUc } from './send-message.uc';

// Правила и их таблицы — у тестов правил домена; здесь — проводка: отправитель
// из субъекта, адресат от фасада `user`, цель ответа из репозитория, запись и событие.

const AT = T0 + 90_000;
const as = (uuid: string) => new UserCaller<Identified>({ uuid });

let messages: MessageRepoFake;
let user: StubFacade<typeof UserModuleDef>;
let ctx: ReturnType<typeof testAppContext>;

/** Адресат из ответа фасада; `blocked` — заблокировал бота. */
const recipient = (uuid: string, directChannel?: 'blocked') =>
  userSubject({
    uuid,
    roles: ['SUBSCRIBER'],
    ...(directChannel ? { directChannel } : {}),
  }).view();

beforeEach(() => {
  messages = new MessageRepoFake();
  user = new StubFacade(UserModuleDef).answer(GetUserUcDef, ({ uuid }) =>
    ok(recipient(uuid)),
  );
});

function makeUc() {
  ctx = testAppContext({ at: AT });
  return new SendMessageUc(
    { app: ctx.app, facades: new ModuleFacades([user]), messages },
    MessagesModuleDef,
  );
}

const send = (
  caller: string,
  input: { toUserId: string; text?: string; replyTo?: string },
) => makeUc().handle({ text: TEXT, ...input }, as(caller), TEST_TRACE);

const sentEvents = () =>
  ctx.published.filter((e) => e.name === MessageEvents.sent.name);

describe('SendMessageUc — успех', () => {
  it('отправитель — субъект вызова, адресат и текст из входа; сообщение сохранено, событие опубликовано', async () => {
    const res = expectOk(await send(IDS.alice, { toUserId: IDS.bob }));

    expect(messages.saved).toHaveLength(1);
    expect(messages.saved[0]).toMatchObject({
      uuid: res.messageId,
      fromUserId: IDS.alice,
      toUserId: IDS.bob,
      text: TEXT,
      createdAt: AT,
    });
    expect(sentEvents().map((e) => e.payload)).toEqual([
      { messageId: res.messageId, fromUserId: IDS.alice, toUserId: IDS.bob },
    ]);
  });

  it('адресата запрашивает фасад user по toUserId из входа', async () => {
    await send(IDS.alice, { toUserId: IDS.bob });

    expect(user.received.map(({ def, input }) => ({ def, input }))).toEqual([
      { def: GetUserUcDef, input: { uuid: IDS.bob } },
    ]);
  });

  it('ответ: цель читается из репозитория, replyTo записан', async () => {
    const target = message({ fromUserId: IDS.bob, toUserId: IDS.alice });
    messages.seed(target);

    expectOk(
      await send(IDS.alice, { toUserId: IDS.bob, replyTo: target.uuid }),
    );

    expect(messages.saved).toHaveLength(1);
    expect(messages.saved[0]).toMatchObject({ replyTo: target.uuid });
  });
});

describe('SendMessageUc — контексты правил: отказ без записи и события', () => {
  const nothingWritten = () => {
    expect(messages.saved).toEqual([]);
    expect(sentEvents()).toEqual([]);
  };

  it('себе: отправитель берётся из субъекта — MESSAGE_RECIPIENT_IS_SELF', async () => {
    const res = await send(IDS.alice, { toUserId: IDS.alice });

    expectErr(res, 'MESSAGE_RECIPIENT_IS_SELF');
    nothingWritten();
  });

  it('фасад отвечает blocked — MESSAGE_RECIPIENT_UNREACHABLE', async () => {
    user.answer(GetUserUcDef, ({ uuid }) => ok(recipient(uuid, 'blocked')));

    const error = expectErr(
      await send(IDS.alice, { toUserId: IDS.bob }),
      'MESSAGE_RECIPIENT_UNREACHABLE',
    );

    expect(error.payload).toEqual({ toUserId: IDS.bob });
    nothingWritten();
  });

  it('ответ на сообщение, адресованное не мне — MESSAGE_REPLY_TARGET_INVALID', async () => {
    const foreign = message({ fromUserId: IDS.bob, toUserId: IDS.carol });
    messages.seed(foreign);

    expectErr(
      await send(IDS.alice, { toUserId: IDS.bob, replyTo: foreign.uuid }),
      'MESSAGE_REPLY_TARGET_INVALID',
    );
    nothingWritten();
  });

  it('неизвестный адресат: USER_NOT_FOUND от фасада доходит как есть', async () => {
    user.answer(GetUserUcDef, ({ uuid }) =>
      err(UserErrors.NOT_FOUND.make({ uuid })),
    );

    const error = expectErr(
      await send(IDS.alice, { toUserId: IDS.stranger }),
      'USER_NOT_FOUND',
    );

    expect(error.payload).toEqual({ uuid: IDS.stranger });
    nothingWritten();
  });
});
