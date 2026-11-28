import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ListAbandonmentRecipientsUc } from './list-abandonment-recipients.uc';
import {
  MENTOR_ID,
  makeEnv,
  mentor,
  REQ,
  state,
  system,
} from './stream-uc.fixture';

// Кого известить об уходе студента: правило пропуска — в домене
// (`AbandonmentRecipientsDqs`), UC только находит поток и отдаёт ответ.
// `self + voluntary` — ментору, `mentor + inactivity` — студенту, остальное
// и отсутствие потока — никому.

const S = (n: number) =>
  `0b6f2c1e-8a4d-4f3b-9c2e-${String(n).padStart(12, '0')}`;
const USER = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';

type Who = 'self' | 'mentor';
type Cause = 'voluntary' | 'inactivity' | 'by_mentor';

let env: ReturnType<typeof makeEnv>;
const ask = (
  input: { streamId?: string; who: Who; cause: Cause },
  caller = system,
) =>
  new ListAbandonmentRecipientsUc(env.deps, StreamModuleDef).handle(
    { streamId: S(1), userId: USER, ...input },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.streams.seed(state('active', { uuid: S(1), mentorId: MENTOR_ID }));
});

describe('ListAbandonmentRecipientsUc', () => {
  it('self + voluntary — адресат ментор потока', async () => {
    expect(expectOk(await ask({ who: 'self', cause: 'voluntary' }))).toEqual([
      { mentorId: MENTOR_ID },
    ]);
  });

  it('mentor + inactivity — адресат сам студент из входа', async () => {
    expect(expectOk(await ask({ who: 'mentor', cause: 'inactivity' }))).toEqual(
      [{ userId: USER }],
    );
  });

  it.each([
    ['mentor', 'by_mentor'],
    ['self', 'inactivity'],
    ['self', 'by_mentor'],
  ] as const)('%s + %s — сообщать некому', async (who, cause) => {
    expect(expectOk(await ask({ who, cause }))).toEqual([]);
  });

  it('потока нет — пусто, даже когда по таблице адресат был бы ментор', async () => {
    expect(
      expectOk(await ask({ streamId: S(2), who: 'self', cause: 'voluntary' })),
    ).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    const res = await ask({ who: 'self', cause: 'voluntary' }, mentor as never);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
