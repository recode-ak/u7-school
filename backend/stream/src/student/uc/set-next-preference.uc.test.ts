import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { SetNextPreferenceUc } from './set-next-preference.uc';
import {
  MODULE,
  makeEnv,
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  STUDENT,
  stranger,
  streamOf,
  studentState,
  USER,
} from './student-uc.fixture';

// «Что дальше?» выпускника: запись находится по субъекту и потоку
// (`OwnStudentDqs`), id записи во входе нет — чужую не назвать. Правила выбора
// (кто и что может выбрать) — в тестах `StudentAr.choosePreference`; здесь —
// поиск записи, запись и событие, повтор без записи; выбор записи среди
// нескольких потока — `own-student.dqs.test.ts`. Право — `allowAll`.

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const LIVE_ELSEWHERE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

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
  status: 'advanced' | 'not_advanced' | 'unfinished' = 'advanced',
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
  env.seedStreams(streamOf('completed'));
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

  it('событие nextPreferenceChosen { studentId, userId, streamId, moduleId, preference } — единственное; модуль — из потока', async () => {
    env.seedStudents(graduate());

    expectOk(await choose('wants_next'));

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.nextPreferenceChosen',
        {
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          moduleId: MODULE,
          preference: 'wants_next',
        },
      ],
    ]);
  });

  it('потока записи нет (порча данных) — STUDENT_NOT_FOUND, ничего не записано', async () => {
    env = makeEnv();
    env.seedStudents(graduate());

    expectErr(await choose('wants_repeat'), 'STUDENT_NOT_FOUND');
    nothingWritten();
  });

  it.each(['not_advanced', 'unfinished'] as const)(
    '%s: «повторить» допустимо — запись и событие',
    async (status) => {
      env.seedStudents(graduate(status));

      expect(expectOk(await choose('wants_repeat'))).toEqual({ changed: true });

      expect(stored().completionDetails?.nextPreference).toBe('wants_repeat');
      expect(env.ctx.published).toHaveLength(1);
    },
  );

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

describe('SetNextPreferenceUc — отказ домена проходит как ошибка', () => {
  it.each(['not_advanced', 'unfinished'] as const)(
    'отказ домена (%s + «дальше») проходит ошибкой STUDENT_NEXT_NOT_ALLOWED, ничего не записано; матрица правил — `StudentAr.choosePreference`',
    async (status) => {
      env.seedStudents(graduate(status));

      expectErr(await choose('wants_next'), 'STUDENT_NEXT_NOT_ALLOWED');

      nothingWritten();
    },
  );
});

describe('SetNextPreferenceUc — запись находится по субъекту и потоку', () => {
  it('записи в потоке нет — STUDENT_NOT_FOUND', async () => {
    env.seedStudents();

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
});

describe('SetNextPreferenceUc — две живые записи у вызывающего (мульти-запись)', () => {
  const elsewhere = () =>
    studentState('active', {
      uuid: LIVE_ELSEWHERE,
      streamId: OTHER_STREAM,
    });

  it.each([
    ['завершённая раньше', () => [graduate(), elsewhere()]],
    ['завершённая позже', () => [elsewhere(), graduate()]],
  ])(
    'завершённая запись потока и живая в другом (%s): выбор пишется в запись потока, чужая не тронута, событие одно',
    async (_, rows) => {
      env.seedStreams(
        streamOf('completed'),
        streamOf('active', { uuid: OTHER_STREAM }),
      );
      env.seedStudents(...rows());

      expect(expectOk(await choose('wants_next'))).toEqual({ changed: true });

      expect(stored().completionDetails?.nextPreference).toBe('wants_next');
      expect(stored(LIVE_ELSEWHERE).status).toBe('active');
      expect(stored(LIVE_ELSEWHERE).version).toBe(0);
      expect(env.ctx.published.map((e) => e.payload)).toMatchObject([
        { studentId: STUDENT, streamId: STREAM, preference: 'wants_next' },
      ]);
    },
  );
});
