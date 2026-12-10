import { describe, expect, test } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { CoreErrors, err, ok } from 'dmg-core';
import { ProfileAchievements } from './profile-achievements';
import { ReadStub } from './read-stub.test-kit';

// Достижения человека — единственный владелец правил: какие виды по каким
// источникам и в каком порядке (студент, ментор, автор — не порядок нахождения;
// автором делает курсы или модули), какие чтения и с какими входами идут,
// что при отказе источника (вида нет, а не отказ узла) и что значит `skip`
// (источники пропущенного вида не читаются), сколько участий за каждым видом
// (сводка карточки). Карточка и окна проверяют только, что берут достижения
// отсюда.

const OWNER = '00000000-0000-4000-8000-0000000c0001';

/** Участие номер `n`: запись и поток. */
const studyRow = (n: number) => ({
  studentId: `00000000-0000-4000-8000-0000000d${String(n).padStart(4, '0')}`,
  streamId: `00000000-0000-4000-8000-0000000e${String(n).padStart(4, '0')}`,
});

const NONE = { student: false, mentor: false, courses: false, modules: false };

describe('ProfileAchievements — набор по источникам', () => {
  test.each([
    ['источников нет', {}, []],
    ['только студент', { student: true }, ['student']],
    ['только ментор', { mentor: true }, ['mentor']],
    ['автор по курсам', { courses: true }, ['author']],
    ['автор по модулям', { modules: true }, ['author']],
    [
      'курсы и модули вместе — автор один раз',
      { courses: true, modules: true },
      ['author'],
    ],
    [
      'ментор и студент — порядок набора, а не нахождения',
      { mentor: true, student: true },
      ['student', 'mentor'],
    ],
    [
      'все три',
      { student: true, mentor: true, courses: true },
      ['student', 'mentor', 'author'],
    ],
  ] as const)('%s', (_title, sources, expected) => {
    expect(ProfileAchievements.of({ ...NONE, ...sources })).toEqual([
      ...expected,
    ]);
  });
});

const STUDY = { streams: [studyRow(1)] };

/** Все источники отвечают: студент, ментор и автор. */
const fullStub = () =>
  new ReadStub()
    .answer(GetUserStudyUcDef, ok(STUDY))
    .answer(ListStreamsUcDef, ok([{ uuid: 'stream-1' }]))
    .answer(ListCoursesUcDef, ok([{ uuid: 'course-1', title: 'Курс 1' }]))
    .answer(ListModulesUcDef, ok([{ uuid: 'module-1', title: 'Модуль 1' }]));

const refused = err(CoreErrors.SERVER_INTERNAL.make());

const callsOf = (stub: ReadStub, uc: string) =>
  stub.calls.filter((call) => call.uc === uc).map((call) => call.input);

describe('ProfileAchievements.load — чтения', () => {
  test('входы источников по userId; getUserStudy один раз; модули опубликованные; без limit; всего четыре чтения', async () => {
    const stub = fullStub();

    await ProfileAchievements.load(stub.read, OWNER);

    expect(callsOf(stub, 'getUserStudy')).toStrictEqual([{ userId: OWNER }]);
    expect(callsOf(stub, 'listStreams')).toStrictEqual([{ mentorId: OWNER }]);
    expect(callsOf(stub, 'listCourses')).toStrictEqual([{ authorId: OWNER }]);
    expect(callsOf(stub, 'listModules')).toStrictEqual([
      { authorId: OWNER, status: 'published' },
    ]);
    expect(stub.calls).toHaveLength(4);
  });

  test('все источники есть — виды в порядке набора, сводка с числами, участия отдаются', async () => {
    const loaded = await ProfileAchievements.load(fullStub().read, OWNER);

    expect(loaded).toEqual({
      kinds: ['student', 'mentor', 'author'],
      participation: {
        student: 1,
        mentor: 1,
        author: { courses: 1, modules: 1 },
      },
      study: STUDY,
    });
  });

  test('сводка считает все записи источника: потоков студента, потоков ментора, курсов и модулей', async () => {
    const stub = fullStub()
      .answer(GetUserStudyUcDef, ok({ streams: [studyRow(1), studyRow(2)] }))
      .answer(
        ListStreamsUcDef,
        ok([{ uuid: 's-1' }, { uuid: 's-2' }, { uuid: 's-3' }]),
      )
      .answer(ListCoursesUcDef, ok([]))
      .answer(ListModulesUcDef, ok([{ uuid: 'm-1' }, { uuid: 'm-2' }]));

    const loaded = await ProfileAchievements.load(stub.read, OWNER);

    expect(loaded.participation).toEqual({
      student: 2,
      mentor: 3,
      author: { courses: 0, modules: 2 },
    });
  });
});

describe('ProfileAchievements.load — отказ источника: вида нет, узел не отказывает', () => {
  test.each([
    [
      'учёба (getUserStudy)',
      GetUserStudyUcDef,
      fullStub(),
      {
        kinds: ['mentor', 'author'],
        participation: { mentor: 1, author: { courses: 1, modules: 1 } },
      },
    ],
    [
      'потоки ментора (listStreams)',
      ListStreamsUcDef,
      fullStub(),
      {
        kinds: ['student', 'author'],
        participation: { student: 1, author: { courses: 1, modules: 1 } },
        study: STUDY,
      },
    ],
    [
      'курсы (listCourses), модулей нет',
      ListCoursesUcDef,
      fullStub().answer(ListModulesUcDef, ok([])),
      {
        kinds: ['student', 'mentor'],
        participation: { student: 1, mentor: 1 },
        study: STUDY,
      },
    ],
    [
      'модули (listModules), курсов нет',
      ListModulesUcDef,
      fullStub().answer(ListCoursesUcDef, ok([])),
      {
        kinds: ['student', 'mentor'],
        participation: { student: 1, mentor: 1 },
        study: STUDY,
      },
    ],
  ] as const)('%s', async (_title, failed, stub, expected) => {
    const loaded = await ProfileAchievements.load(
      stub.answer(failed, refused).read,
      OWNER,
    );

    expect(loaded).toEqual(expected as never);
  });

  test('отказал один из двух источников автора, второй дал — автор остаётся', async () => {
    const stub = fullStub().answer(ListCoursesUcDef, refused);

    const loaded = await ProfileAchievements.load(stub.read, OWNER);

    expect(loaded.kinds).toContain('author');
  });
});

describe('ProfileAchievements.load — skip', () => {
  test.each([
    ['student', ['getUserStudy'], ['mentor', 'author'], false],
    ['mentor', ['listStreams'], ['student', 'author'], true],
    ['author', ['listCourses', 'listModules'], ['student', 'mentor'], true],
  ] as const)(
    'skip %s: его источники не читаются, вида в ответе нет',
    async (skip, notRead, kinds, hasStudy) => {
      const stub = fullStub();

      const loaded = await ProfileAchievements.load(stub.read, OWNER, skip);

      for (const uc of notRead) expect(callsOf(stub, uc)).toEqual([]);
      expect(stub.calls).toHaveLength(4 - notRead.length);
      expect(loaded.kinds).toEqual([...kinds]);
      expect(loaded.study !== undefined).toBe(hasStudy);
    },
  );
});
