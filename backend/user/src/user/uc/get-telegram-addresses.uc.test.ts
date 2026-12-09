import { beforeEach, describe, expect, it } from 'bun:test';
import { type UserAr, UserModuleDef } from '@u7-scl/domain/user/contract';
import { type ReadonlyAr, SystemCaller } from 'dmg-core';
import { expectOk } from 'dmg-core/testing';
import { GetTelegramAddressesUc } from './get-telegram-addresses.uc';
import {
  MEMBER_ID,
  MISSING_ID,
  makeEnv,
  OTHER_ID,
  REQ,
  userState,
} from './user-uc.fixture';

// Раньше жил в `user.module.test.ts` на отдельном фейке (Б-5): вынесен к UC.

let env: ReturnType<typeof makeEnv>;
const uc = () => new GetTelegramAddressesUc(env.deps, UserModuleDef);
const system = new SystemCaller<ReadonlyAr<UserAr>>({
  kind: 'useCase',
  module: 'probe',
  name: 'probe',
});

beforeEach(() => {
  env = makeEnv();
  env.seed(
    userState({ telegramId: 111 }),
    userState({ uuid: OTHER_ID, telegramId: 222 }),
  );
});

describe('GetTelegramAddressesUc', () => {
  it('адреса как есть, в порядке входа, одним запросом', async () => {
    const res = await uc().handle(
      { userIds: [OTHER_ID, MEMBER_ID] },
      system,
      REQ,
    );

    expect(expectOk(res)).toEqual({
      addresses: [
        { userId: OTHER_ID, telegramId: 222 },
        { userId: MEMBER_ID, telegramId: 111 },
      ],
    });
    expect(env.asked.byIds).toEqual([[OTHER_ID, MEMBER_ID]]);
  });

  it('нет профиля — пользователя нет в ответе, без ошибки', async () => {
    const res = await uc().handle(
      { userIds: [MEMBER_ID, MISSING_ID] },
      system,
      REQ,
    );

    expect(expectOk(res)).toEqual({
      addresses: [{ userId: MEMBER_ID, telegramId: 111 }],
    });
  });
});
