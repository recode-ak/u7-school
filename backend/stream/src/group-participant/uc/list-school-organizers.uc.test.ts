import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ORGANIZER_ID } from '../../stream/uc/stream-uc.fixture';
import {
  makeEnv,
  mentor,
  OTHER_USER,
  REQ,
  system,
  withSchool,
} from '../group-participant-uc.fixture';
import { ListSchoolOrganizersUc } from './list-school-organizers.uc';

// Получатели уведомлений о заявках и постороннем (В4, В7, П-2): только
// организаторы школы — из порта `school`, не менторы потоков. Query без входа,
// вызывается системой по событию.

let env: ReturnType<typeof makeEnv>;

const ask = (
  organizerIds: readonly string[],
  caller: typeof system | typeof mentor = system,
) =>
  new ListSchoolOrganizersUc(
    withSchool(env, { organizerIds: () => organizerIds }),
    StreamModuleDef,
  ).handle({}, caller, REQ);

beforeEach(() => {
  env = makeEnv();
});

describe('ListSchoolOrganizersUc', () => {
  it('организаторы школы — по userId в порядке списка сборки', async () => {
    expect(expectOk(await ask([ORGANIZER_ID, OTHER_USER]))).toEqual([
      { userId: ORGANIZER_ID },
      { userId: OTHER_USER },
    ]);
  });

  it('организаторов нет — пустой список', async () => {
    expect(expectOk(await ask([]))).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    const res = await ask([ORGANIZER_ID], mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
