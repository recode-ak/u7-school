import { beforeEach, describe, expect, it } from 'bun:test';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { SyncNickUc } from './sync-nick.uc';
import { MEMBER_ID, makeEnv, REQ, selfCaller, T1 } from './user-uc.fixture';

// Проводка: субъект из вызова, ветки Ar — в `user.ar.test.ts`. Раннер зовёт
// UC только при расхождении ника; повторный вызов — безопасная идемпотентность.

let env: ReturnType<typeof makeEnv>;
const uc = () => new SyncNickUc(env.deps, UserModuleDef);

beforeEach(() => {
  env = makeEnv();
});

describe('SyncNickUc', () => {
  it('ник сменился: ответ пуст, запись сохранена', async () => {
    const self = env.seedSelf({ nick: 'old' });

    expect(expectOk(await uc().handle({ nick: 'new' }, self, REQ))).toEqual({});

    expect(env.stored(MEMBER_ID)).toMatchObject({
      nick: 'new',
      updatedAt: T1,
      version: 1,
    });
  });

  it('вход без ника — ник снят', async () => {
    const self = env.seedSelf({ nick: 'old' });

    expectOk(await uc().handle({}, self, REQ));

    expect('nick' in env.stored(MEMBER_ID)).toBe(false);
  });

  it('ник тот же — записи нет', async () => {
    const self = env.seedSelf({ nick: 'anna' });

    expectOk(await uc().handle({ nick: 'anna' }, self, REQ));

    expect(env.users.saved).toEqual([]);
  });

  it('записи субъекта нет — USER_NOT_FOUND с его uuid', async () => {
    const error = expectErr(
      await uc().handle({ nick: 'new' }, selfCaller(), REQ),
      'USER_NOT_FOUND',
    );

    expect(error.payload).toEqual({ uuid: MEMBER_ID });
  });
});
