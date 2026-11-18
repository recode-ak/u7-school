import { beforeEach, describe, expect, it } from 'bun:test';
import { type UserAr, UserModuleDef } from '@u7-scl/domain/user/contract';
import { type ReadonlyAr, SystemCaller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import { LeaveCommunityUc } from './leave-community.uc';
import {
  asAdmin,
  asMember,
  MEMBER_ID,
  MISSING_ID,
  makeEnv,
  REQ,
  T1,
  userState,
} from './user-uc.fixture';

// Парный `JoinCommunityUc`: тот же вызывающий (система), та же схема входа.

let env: ReturnType<typeof makeEnv>;
const uc = () => new LeaveCommunityUc(env.deps, UserModuleDef);
const system = new SystemCaller<ReadonlyAr<UserAr>>({
  kind: 'useCase',
  module: 'probe',
  name: 'probe',
});
const input = { userId: MEMBER_ID, community: 'school' as const };

beforeEach(() => {
  env = makeEnv();
  env.seed(userState({ roles: ['MENTOR', 'SUBSCRIBER'] }));
});

describe('LeaveCommunityUc', () => {
  it('система: SUBSCRIBER снят, остальные роли целы, версия и время обновлены', async () => {
    const res = await uc().handle(input, system, REQ);

    expect(expectOk(res)).toEqual({});
    expect(env.stored(MEMBER_ID)).toMatchObject({
      roles: ['MENTOR'],
      updatedAt: T1,
      version: 1,
    });
  });

  it('единственная роль SUBSCRIBER снята — остаётся GUEST', async () => {
    env.seed(userState({ roles: ['SUBSCRIBER'] }));

    expectOk(await uc().handle(input, system, REQ));

    expect(env.stored(MEMBER_ID).roles).toEqual(['GUEST']);
  });

  it('SUBSCRIBER нет — ok, версия не растёт', async () => {
    env.seed(userState({ roles: ['MENTOR'] }));

    expectOk(await uc().handle(input, system, REQ));

    expect(env.stored(MEMBER_ID).version).toBe(0);
  });

  it('пользователя нет — USER_NOT_FOUND с uuid', async () => {
    const error = expectErr(
      await uc().handle({ ...input, userId: MISSING_ID }, system, REQ),
      'USER_NOT_FOUND',
    );

    expect(error.payload).toEqual({ uuid: MISSING_ID });
  });

  it('ключ вне списка — INPUT_VALIDATION, роли не тронуты', async () => {
    expectErr(
      await uc().handle(
        { userId: MEMBER_ID, community: 'other' } as never,
        system,
        REQ,
      ),
      'INPUT_VALIDATION',
    );

    expect(env.stored(MEMBER_ID).roles).toEqual(['MENTOR', 'SUBSCRIBER']);
    expect(env.users.saved).toEqual([]);
  });

  it.each([
    ['администратор', asAdmin],
    ['наставник', asMember],
  ])(
    '%s (UserCaller) отклонён по callers — UNAUTHORIZED',
    async (_, caller) => {
      const error = expectErr(
        await uc().handle(input, caller as never, REQ),
        'UNAUTHORIZED',
      );

      expect(error.payload).toMatchObject({ callerKind: 'user' });
      expect(env.stored(MEMBER_ID).roles).toEqual(['MENTOR', 'SUBSCRIBER']);
      expect(env.users.saved).toEqual([]);
    },
  );
});
