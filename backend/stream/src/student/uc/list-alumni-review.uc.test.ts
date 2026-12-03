import { beforeEach, describe, expect, it } from 'bun:test';
import {
  ALUMNI_REVIEW_BATCH,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import { organizer } from '../../stream/uc/stream-uc.fixture';
import type { StreamUser } from '../../stream.module';
import { ListAlumniReviewUc } from './list-alumni-review.uc';
import {
  ALUMNI_REVIEW_MONTHS,
  admin,
  anonymous,
  DAY,
  makeEnv,
  mentor,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Список пересмотра выпускников (Ф7, В6, П-3): по человеку одна строка —
// последняя его запись-выпускник; кому пора — решает `AlumniReviewDqs`, её
// ветки — в её тесте. Здесь — своя ответственность UC: сборка строки
// (название потока, выбор, последний учебный момент), порядок и пачка,
// срок школы из зависимостей, чтение без записи, право.

/** Через 250 дней после выпуска `T0` срок в 6 месяцев вышел с запасом. */
const NOW = T0 + 250 * DAY;
const OTHER_USER = '99999999-9999-4999-8999-999999999999';

const userOf = (n: number) =>
  `00000000-0000-4000-8000-1${String(n).padStart(11, '0')}`;
const recordOf = (n: number) =>
  `00000000-0000-4000-8000-2${String(n).padStart(11, '0')}`;

type Preference = 'wants_next' | 'wants_repeat' | 'undecided';

/** Запись-выпускник человека `user` с выбором `choice`, завершена в `completedAt`. */
const graduate = (
  n: number,
  extra: Parameters<typeof studentState>[1] & { choice?: Preference } = {},
  user = USER,
) => {
  const { choice = 'undecided', ...state } = extra;
  return studentState('advanced', {
    uuid: recordOf(n),
    userId: user,
    completedAt: T0,
    completionDetails: { nextPreference: choice },
    ...state,
  });
};

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  deps: Partial<typeof env.deps> = {},
) =>
  new ListAlumniReviewUc({ ...env.deps, ...deps }, StreamModuleDef).handle(
    {},
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(NOW);
  env.seedStreams(
    streamOf('completed', { uuid: STREAM, title: 'Поток A' }),
    streamOf('completed', { uuid: OTHER_STREAM, title: 'Поток B' }),
  );
});

describe('ListAlumniReviewUc', () => {
  it('выпускнику пора: строка — человек, название потока, последний учебный момент, выбор; срок школы рядом', async () => {
    env.seedStudents(graduate(1, { choice: 'wants_repeat' }));

    expect(expectOk(await ask())).toEqual({
      reviewMonths: ALUMNI_REVIEW_MONTHS,
      alumni: [
        {
          userId: USER,
          streamTitle: 'Поток A',
          lastStudiedAt: T0,
          nextPreference: 'wants_repeat',
        },
      ],
    });
  });

  it('у человека две записи-выпускника: одна строка — по последнему выпуску (поток, выбор, момент)', async () => {
    env.seedStudents(
      graduate(1, { choice: 'wants_repeat' }),
      graduate(2, {
        streamId: OTHER_STREAM,
        completedAt: T0 + 30 * DAY,
        choice: 'undecided',
      }),
    );

    const { alumni } = expectOk(await ask());

    expect(alumni).toEqual([
      {
        userId: USER,
        streamTitle: 'Поток B',
        lastStudiedAt: T0 + 30 * DAY,
        nextPreference: 'undecided',
      },
    ]);
  });

  it('запись без completionDetails (старые данные) — выбор undecided', async () => {
    env.seedStudents(graduate(1, { completionDetails: undefined }));

    const { alumni } = expectOk(await ask());

    expect(alumni.map((one) => one.nextPreference)).toEqual(['undecided']);
  });

  it('порядок — давние первыми, как отдаёт DQS', async () => {
    env.seedStudents(
      graduate(1, { completedAt: T0 + 10 * DAY }),
      graduate(2, {}, OTHER_USER),
    );

    const { alumni } = expectOk(await ask());

    expect(alumni.map((one) => one.userId)).toEqual([OTHER_USER, USER]);
  });

  it('пачка: не больше ALUMNI_REVIEW_BATCH, остаются самые давние', async () => {
    const total = ALUMNI_REVIEW_BATCH + 1;
    env.seedStudents(
      ...Array.from({ length: total }, (_, n) =>
        graduate(n, { completedAt: T0 + n * DAY }, userOf(n)),
      ),
    );

    const { alumni } = expectOk(await ask());

    expect(alumni.map((one) => one.userId)).toEqual(
      Array.from({ length: ALUMNI_REVIEW_BATCH }, (_, n) => userOf(n)),
    );
  });

  it('пора никому — пустой список, срок школы всё равно в ответе', async () => {
    env.seedStudents(graduate(1, { completedAt: NOW - DAY }));

    expect(expectOk(await ask())).toEqual({
      reviewMonths: ALUMNI_REVIEW_MONTHS,
      alumni: [],
    });
  });

  it('срок берётся из зависимостей модуля, а не из константы: 12 месяцев — выпускник 250 дней назад ещё не в списке', async () => {
    env.seedStudents(graduate(1));

    expect(expectOk(await ask(organizer, { alumniReviewMonths: 12 }))).toEqual({
      reviewMonths: 12,
      alumni: [],
    });
  });

  it('читает, не пишет: ничего не записано и не опубликовано', async () => {
    env.seedStudents(graduate(1));

    expect(expectOk(await ask()).alumni).toHaveLength(1);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it.each([
    ['организатор школы', organizer, 'ok'],
    ['администратор', admin, 'ok'],
    ['ментор вне организаторов', mentor, 'ACCESS_DENIED'],
    ['студент, владелец записи', owner, 'ACCESS_DENIED'],
    ['гость', anonymous, 'UNAUTHORIZED'],
  ] as const)('право: %s → %s', async (_, caller, expected) => {
    env.seedStudents(graduate(1));

    const res = await ask(caller);

    if (expected === 'ok') expectOk(res);
    else expectErr(res, expected);
  });
});
