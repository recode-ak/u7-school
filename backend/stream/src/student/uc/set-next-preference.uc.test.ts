import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { SetNextPreferenceUc } from './set-next-preference.uc';
import {
  DAY,
  makeEnv,
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  STUDENT,
  stranger,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// «Что дальше?» выпускника (Р-20): запись находится по субъекту и потоку
// (`OwnStudentDqs`), id записи во входе нет — чужую не назвать. Правила выбора
// (кто и что может выбрать) — в тестах `StudentAr.choosePreference`; здесь —
// поиск записи, запись и событие, повтор без записи. Право — `allowAll`.

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NEWEST = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

type Preference = 'wants_next' | 'wants_repeat' | 'undecided';

let env: ReturnType<typeof makeEnv>;
const uc = () => new SetNextPreferenceUc(env.deps, StreamModuleDef);
const choose = (
  preference: Preference,
  caller: Caller<StreamUser> = owner,
  streamId = STREAM,
) => uc().handle({ streamId, preference }, caller, REQ);

/** Завершённая запись владельца с выбором `preference`. */
const graduate = (
  status: 'advanced' | 'not_advanced' = 'advanced',
  preference: Preference = 'undecided',
  extra: Parameters<typeof studentState>[1] = {},
) =>
  studentState(status, {
    completionDetails: { nextPreference: preference },
    ...extra,
  });

const stored = (uuid = STUDENT) =>
  env.students.restoredOrThrow(uuid).snapshot();
const nothingWritten = () => {
  expect(env.students.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

beforeEach(() => {
  env = makeEnv();
});

describe('SetNextPreferenceUc — выбор', () => {
  it('advanced: «повторить» записано на запись субъекта, ответ changed: true', async () => {
    env.seedStudents(graduate());

    expect(expectOk(await choose('wants_repeat'))).toEqual({ changed: true });

    expect(stored().completionDetails).toEqual({
      nextPreference: 'wants_repeat',
    });
    expect(stored().version).toBe(1);
  });

  it('событие nextPreferenceChosen { studentId, userId, streamId, preference } — единственное', async () => {
    env.seedStudents(graduate());

    expectOk(await choose('wants_next'));

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.nextPreferenceChosen',
        {
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          preference: 'wants_next',
        },
      ],
    ]);
  });

  it('not_advanced: «повторить» допустимо — запись и событие', async () => {
    env.seedStudents(graduate('not_advanced'));

    expect(expectOk(await choose('wants_repeat'))).toEqual({ changed: true });

    expect(stored().completionDetails?.nextPreference).toBe('wants_repeat');
    expect(env.ctx.published).toHaveLength(1);
  });

  it('смена выбора: «дальше» → «не решил» — changed: true, второе событие с новым значением', async () => {
    env.seedStudents(graduate('advanced', 'wants_next'));

    expect(expectOk(await choose('undecided'))).toEqual({ changed: true });

    expect(stored().completionDetails?.nextPreference).toBe('undecided');
    expect(env.ctx.published.map((e) => e.payload)).toMatchObject([
      { preference: 'undecided' },
    ]);
  });

  it('повтор того же значения — changed: false, ничего не записано и события нет', async () => {
    env.seedStudents(graduate('advanced', 'wants_repeat'));

    expect(expectOk(await choose('wants_repeat'))).toEqual({ changed: false });

    nothingWritten();
  });
});

describe('SetNextPreferenceUc — отказы домена проходят как ошибки', () => {
  it.each(['enrolled', 'active', 'abandoned'] as const)(
    'запись %s — STUDENT_NOT_COMPLETED, ничего не записано',
    async (status) => {
      env.seedStudents(studentState(status));

      expectErr(await choose('wants_repeat'), 'STUDENT_NOT_COMPLETED');

      nothingWritten();
    },
  );

  it('not_advanced + «дальше» — STUDENT_NEXT_NOT_ALLOWED, ничего не записано', async () => {
    env.seedStudents(graduate('not_advanced'));

    expectErr(await choose('wants_next'), 'STUDENT_NEXT_NOT_ALLOWED');

    nothingWritten();
  });
});

describe('SetNextPreferenceUc — запись находится по субъекту и потоку', () => {
  it('записи в потоке нет — STUDENT_NOT_FOUND', async () => {
    env.seedStudents();

    expectErr(await choose('wants_repeat'), 'STUDENT_NOT_FOUND');

    nothingWritten();
  });

  it('запись пользователя в другом потоке не подходит — STUDENT_NOT_FOUND', async () => {
    env.seedStudents(
      graduate('advanced', 'undecided', { streamId: OTHER_STREAM }),
    );

    expectErr(await choose('wants_repeat'), 'STUDENT_NOT_FOUND');

    nothingWritten();
  });

  it('чужая запись того же потока не находится: у вызывающего её нет — STUDENT_NOT_FOUND, чужая не тронута', async () => {
    env.seedStudents(graduate());

    expectErr(await choose('wants_repeat', stranger), 'STUDENT_NOT_FOUND');

    nothingWritten();
    expect(stored().completionDetails?.nextPreference).toBe('undecided');
  });

  it('у вызывающего своя запись и есть чужая в том же потоке — пишется только своя', async () => {
    env.seedStudents(
      graduate(),
      graduate('advanced', 'undecided', {
        uuid: OTHER_STUDENT,
        userId: OTHER_ID,
      }),
    );

    expectOk(await choose('wants_next'));

    expect(stored().completionDetails?.nextPreference).toBe('wants_next');
    expect(stored(OTHER_STUDENT).completionDetails?.nextPreference).toBe(
      'undecided',
    );
  });

  it('во входе нет id записи: чужой studentId, присланный в обход схемы, игнорируется', async () => {
    env.seedStudents(
      graduate(),
      graduate('advanced', 'undecided', {
        uuid: OTHER_STUDENT,
        userId: OTHER_ID,
      }),
    );

    expectOk(
      await uc().handle(
        {
          streamId: STREAM,
          preference: 'wants_next',
          studentId: OTHER_STUDENT,
        } as never,
        owner,
        REQ,
      ),
    );

    expect(stored().completionDetails?.nextPreference).toBe('wants_next');
    expect(stored(OTHER_STUDENT).completionDetails?.nextPreference).toBe(
      'undecided',
    );
  });

  it('две записи в потоке — пишется самая новая по enrolledAt', async () => {
    env.seedStudents(
      graduate('advanced', 'undecided'),
      graduate('advanced', 'undecided', {
        uuid: NEWEST,
        enrolledAt: T0 + DAY,
      }),
    );

    expectOk(await choose('wants_repeat'));

    expect(stored(NEWEST).completionDetails?.nextPreference).toBe(
      'wants_repeat',
    );
    expect(stored(STUDENT).completionDetails?.nextPreference).toBe('undecided');
  });

  it('свежая запись ещё идёт, старая завершена — выбор относится к свежей: STUDENT_NOT_COMPLETED', async () => {
    env.seedStudents(
      graduate('advanced', 'undecided'),
      studentState('active', { uuid: NEWEST, enrolledAt: T0 + DAY }),
    );

    expectErr(await choose('wants_repeat'), 'STUDENT_NOT_COMPLETED');

    nothingWritten();
  });
});
