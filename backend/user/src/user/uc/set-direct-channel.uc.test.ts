import { beforeEach, describe, expect, it } from 'bun:test';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { SetDirectChannelUc } from './set-direct-channel.uc';
import {
  MEMBER_ID,
  makeEnv,
  REQ,
  selfCaller,
  T1,
  userState,
} from './user-uc.fixture';

// Проводка: субъект из вызова (`userId` во входе нет), ветки Ar — в
// `user.ar.test.ts`. Вход допускает только `open` и `blocked` (схема входа).

let env: ReturnType<typeof makeEnv>;
const uc = () => new SetDirectChannelUc(env.deps, UserModuleDef);

beforeEach(() => {
  env = makeEnv();
});

describe('SetDirectChannelUc', () => {
  it('человек заблокировал бота: ответ пуст, запись сохранена', async () => {
    const self = env.seedSelf({ directChannel: 'open' });

    const res = await uc().handle({ directChannel: 'blocked' }, self, REQ);

    expect(expectOk(res)).toEqual({});
    expect(env.stored(MEMBER_ID)).toMatchObject({
      directChannel: 'blocked',
      updatedAt: T1,
      version: 1,
    });
  });

  it('тот же признак — записи нет', async () => {
    const self = env.seedSelf({ directChannel: 'blocked' });

    expectOk(await uc().handle({ directChannel: 'blocked' }, self, REQ));

    expect(env.users.saved).toEqual([]);
  });

  it('сравнение — с записью в репозитории, а не с копией в вызове', async () => {
    env.seed(userState({ directChannel: 'open' }));
    const stale = selfCaller({ directChannel: 'blocked' });

    expectOk(await uc().handle({ directChannel: 'open' }, stale, REQ));

    expect(env.users.saved).toEqual([]);
  });

  it('записи субъекта нет — USER_NOT_FOUND с его uuid', async () => {
    const error = expectErr(
      await uc().handle({ directChannel: 'open' }, selfCaller(), REQ),
      'USER_NOT_FOUND',
    );

    expect(error.payload).toEqual({ uuid: MEMBER_ID });
  });
});
