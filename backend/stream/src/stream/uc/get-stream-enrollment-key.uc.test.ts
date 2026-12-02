import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { GetStreamEnrollmentKeyUc } from './get-stream-enrollment-key.uc';
import {
  admin,
  anonymous,
  makeEnv,
  mentor,
  organizer,
  otherMentor,
  REQ,
  STREAM,
  state,
  student,
} from './stream-uc.fixture';

// Кодовое слово потока (Ф2): query читает только право правки — ментор
// потока, организатор школы, админ. `getStream` слово не отдаёт никому;
// здесь — единственное место чтения.

let env: ReturnType<typeof makeEnv>;
const uc = () => new GetStreamEnrollmentKeyUc(env.deps, StreamModuleDef);
const input = { streamId: STREAM };

beforeEach(() => {
  env = makeEnv();
  env.streams.seed(state('enrollment', { enrollmentKey: 'зимний-набор' }));
});

describe('GetStreamEnrollmentKeyUc', () => {
  it.each([
    ['ментор потока', mentor],
    ['организатор школы', organizer],
    ['админ', admin],
  ] as const)('%s видит слово', async (_, caller) => {
    const res = await uc().handle(input, caller, REQ);

    expect(expectOk(res)).toEqual({ enrollmentKey: 'зимний-набор' });
  });

  it('слова нет — пустой ответ без ключа', async () => {
    env.streams.seed(state('enrollment'));

    const out = expectOk(await uc().handle(input, mentor, REQ));

    expect(out).toEqual({});
    expect('enrollmentKey' in out).toBe(false);
  });

  it('завершённый поток — слово читается: решает только право', async () => {
    env.streams.seed(state('completed', { enrollmentKey: 'слово' }));

    const res = await uc().handle(input, mentor, REQ);

    expect(expectOk(res)).toEqual({ enrollmentKey: 'слово' });
  });

  it.each([
    ['чужой ментор', otherMentor],
    ['студент', student],
  ] as const)('%s — ACCESS_DENIED, слова в отказе нет', async (_, caller) => {
    const res = await uc().handle(input, caller, REQ);

    expectErr(res, 'ACCESS_DENIED');
    expect(JSON.stringify(res)).not.toContain('зимний-набор');
  });

  it('гость не допущен (callers: user) — UNAUTHORIZED', async () => {
    const res = await uc().handle(input, anonymous as never, REQ);

    expectErr(res, 'UNAUTHORIZED');
  });

  it('потока нет — STREAM_NOT_FOUND { streamId }', async () => {
    const other = '99999999-9999-4999-8999-999999999999';

    const res = await uc().handle({ streamId: other }, mentor, REQ);

    expect(expectErr(res, 'STREAM_NOT_FOUND').payload).toEqual({
      streamId: other,
    });
  });

  it.each([
    ['организатор школы', organizer],
    ['админ', admin],
  ] as const)(
    '%s: поток чужой школы — STREAM_NOT_FOUND, слова нет',
    async (_, caller) => {
      env.streams.seed(
        state('enrollment', {
          schoolId: 'b0000000-0000-4000-8000-000000000002',
          enrollmentKey: 'зимний-набор',
        }),
      );

      const res = await uc().handle(input, caller, REQ);

      expect(expectErr(res, 'STREAM_NOT_FOUND').payload).toEqual({
        streamId: STREAM,
      });
      expect(JSON.stringify(res)).not.toContain('зимний-набор');
    },
  );

  it('читает, не пишет', async () => {
    expectOk(await uc().handle(input, mentor, REQ));

    expect(env.streams.saved).toEqual([]);
  });
});
