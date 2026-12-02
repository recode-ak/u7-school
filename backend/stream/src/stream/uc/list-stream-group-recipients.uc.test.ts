import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ListStreamGroupRecipientsUc } from './list-stream-group-recipients.uc';
import {
  MENTOR_ID,
  makeEnv,
  mentor,
  REQ,
  state,
  system,
} from './stream-uc.fixture';

// Получатели групповых уведомлений потока — организаторы школы и ментор
// потока (Р1-6): один query вместо ментора потока. Организаторов UC берёт
// из зависимости `school`, поток — из репозитория; потока нет — только
// организаторы, не ошибка.

const S = (n: number) =>
  `0b6f2c1e-8a4d-4f3b-9c2e-${String(n).padStart(12, '0')}`;
const ORG = '11111111-1111-4111-8111-111111111111';

let env: ReturnType<typeof makeEnv>;
const ask = (
  streamId: string,
  organizers: readonly string[],
  caller = system,
) =>
  new ListStreamGroupRecipientsUc(
    { ...env.deps, school: { organizerIds: () => organizers } },
    StreamModuleDef,
  ).handle({ streamId }, caller, REQ);

beforeEach(() => {
  env = makeEnv();
  env.streams.seed(state('active', { uuid: S(1), mentorId: MENTOR_ID }));
});

describe('ListStreamGroupRecipientsUc', () => {
  it('организатор и ментор потока — оба', async () => {
    expect(expectOk(await ask(S(1), [ORG]))).toEqual([
      { userId: ORG },
      { userId: MENTOR_ID },
    ]);
  });

  it('ментор потока — он же организатор: один получатель', async () => {
    expect(expectOk(await ask(S(1), [MENTOR_ID]))).toEqual([
      { userId: MENTOR_ID },
    ]);
  });

  it('потока нет — только организаторы, не ошибка', async () => {
    expect(expectOk(await ask(S(2), [ORG]))).toEqual([{ userId: ORG }]);
  });

  it('потока и организаторов нет — пустой массив', async () => {
    expect(expectOk(await ask(S(2), []))).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    const res = await ask(S(1), [ORG], mentor as never);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
