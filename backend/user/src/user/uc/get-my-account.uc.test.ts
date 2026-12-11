import { beforeEach, describe, expect, it } from 'bun:test';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { GetMyAccountUc } from './get-my-account.uc';
import {
  MEMBER_ID,
  makeEnv,
  REQ,
  selfCaller,
  userState,
} from './user-uc.fixture';

// Своя запись целиком: uuid — из субъекта, во входе его нет — чужую запись не
// прочесть по построению (образец — `SetTimeZoneUc`).

let env: ReturnType<typeof makeEnv>;
const uc = () => new GetMyAccountUc(env.deps, UserModuleDef);

beforeEach(() => {
  env = makeEnv();
});

describe('GetMyAccountUc', () => {
  it('своя запись из хранилища, а не копия субъекта: зона видна', async () => {
    const self = env.seedSelf({ timeZone: 'Asia/Oral' });

    const res = await uc().handle({}, self, REQ);

    expect(expectOk(res)).toEqual(userState({ timeZone: 'Asia/Oral' }));
  });

  it('записи субъекта нет — USER_NOT_FOUND с его uuid', async () => {
    const error = expectErr(
      await uc().handle({}, selfCaller(), REQ),
      'USER_NOT_FOUND',
    );

    expect(error.payload).toEqual({ uuid: MEMBER_ID });
  });
});
