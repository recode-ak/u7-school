import { describe, expect, test } from 'bun:test';
import { SendMessageUcDef } from '@u7-scl/domain/messages/contract';
import { ProfileReplyScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MESSAGE_ID,
  movedTo,
  OWNER,
  ProfileWorld,
  subjectContext,
  VIEWER,
} from '../profile-world.test-kit';

// Форма «Ответить»: та же форма, что «Написать», плюс `replyTo` — сообщение,
// на которое отвечают; он идёт в UC. Гонка (адресат закрыл бота) — отказ
// перехвачен, экран остаётся на том же адресе с обоими параметрами. Показ
// `blocked` и тексты — как у «Написать» (`profile-message.scode.test.ts`) и
// снимки примеров.

const trace = requestTrace('r-act');
const TEXT = 'Спасибо, разобрался.';
const REPLY_TO = '00000000-0000-4000-8000-0000000c0006';

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileReplyScreenDef.at({ toUserId: OWNER, replyTo: REPLY_TO }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const send = (screen: Opened, revision: number) =>
  screen.act({ action: 'send', input: { text: TEXT }, revision, trace });

const sentInputs = (kit: RuntimeKit) =>
  kit.ucs.calls
    .filter((call) => call.uc === 'sendMessage')
    .map((call) => call.input);

describe('форма «Ответить» — отправка', () => {
  test('вход UC — адресат, текст и replyTo из адреса; итог — переход на подтверждение с адресатом', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit);

    const outcome = await send(screen, 1);

    expect(outcome).toEqual(movedTo('profileMessageSent', { toUserId: OWNER }));
    expect(sentInputs(kit)).toStrictEqual([
      { toUserId: OWNER, text: TEXT, replyTo: REPLY_TO },
    ]);
  });

  test('гонка: RECIPIENT_UNREACHABLE — тот же адрес с обоими параметрами; повторная отправка несёт replyTo', async () => {
    const kit = new ProfileWorld().withUnreachableSend().kit();
    const screen = await open(kit);

    const first = await send(screen, 1);
    kit.ucs.answer(SendMessageUcDef, ok({ messageId: MESSAGE_ID }));
    const second = await send(screen, 2);

    expect(first).toEqual({ kind: 'stayed', revision: 2 });
    expect(second).toEqual(movedTo('profileMessageSent', { toUserId: OWNER }));
    expect(sentInputs(kit).at(-1)).toStrictEqual({
      toUserId: OWNER,
      text: TEXT,
      replyTo: REPLY_TO,
    });
  });
});

describe('форма «Ответить» — доступность', () => {
  test('адресат закрыл бота (blocked) — send отключена', async () => {
    const kit = new ProfileWorld()
      .withPerson({ directChannel: 'blocked' })
      .kit();

    const screen = await open(kit);

    expect(
      screen.view().actions.find((action) => action.name === 'send')
        ?.availability,
    ).toMatchObject({ kind: 'disabled' });
  });
});
