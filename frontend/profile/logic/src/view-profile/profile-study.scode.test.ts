import { describe, expect, test } from 'bun:test';
import { GetUserStudyUcDef } from '@u7-scl/domain/stream/contract';
import { ProfileStudyScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  OWNER,
  ProfileWorld,
  refuse,
  studyRow,
} from '../profile-world.test-kit';

// Код окна «Студенчество»: одно обязательное чтение `getUserStudy` по
// `userId` адреса; одна карточка — участие номер `page` в порядке домена
// (живые первыми, затем свежие), без процентов и идентификаторов, у ушедших
// без конца участия: он приблизительный. Номер за концом — последняя
// карточка; листание — на тот же экран с тем же `userId`. Итоги учёбы — на
// первой карточке. Поле без данных не отдаётся. Слова —
// `profile-study.view.test.ts`.

type Data = DataOf<typeof ProfileStudyScreenDef>;

const trace = requestTrace('r-act');

const ENROLLED = Date.UTC(2026, 8, 1, 10);
const ENDED = Date.UTC(2026, 11, 15, 10);

const open = (kit: RuntimeKit, page = 0) =>
  kit.runtime.open(
    ProfileStudyScreenDef.at({ userId: OWNER, page }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld, page = 0): Promise<Data> =>
  (await open(world.kit(), page)).view().data as Data;

describe('окно «Студенчество» — чтение', () => {
  test('getUserStudy читается с userId адреса', async () => {
    const kit = new ProfileWorld().withStudy([studyRow(1)]).kit();

    await open(kit);

    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getUserStudy')
        .map((call) => call.input),
    ).toStrictEqual([{ userId: OWNER }]);
  });

  test('отказ getUserStudy — отказ экрана', async () => {
    const kit = new ProfileWorld().withStudy([studyRow(1)]).kit();
    kit.ucs.answer(
      GetUserStudyUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const view = (await open(kit)).view();

    expect(view).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });
});

describe('окно «Студенчество» — строка участия', () => {
  test('живое участие: название, статус, зачисление, шаги и время; процента и идентификаторов нет', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, {
        status: 'active',
        enrolledAt: ENROLLED,
        steps: { completed: 3, total: 10, percent: 30 },
        studyMs: 5_400_000,
      }),
    ]);

    const { row } = await dataOf(world);

    expect(row).toStrictEqual({
      title: 'Поток 1',
      status: 'active',
      enrolledAt: ENROLLED,
      steps: { completed: 3, total: 10 },
      studyMs: 5_400_000,
    });
  });

  test('пройденное участие: конец участия отдаётся', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, { status: 'advanced', enrolledAt: ENROLLED, endedAt: ENDED }),
    ]);

    const { row } = await dataOf(world);

    expect(row).toStrictEqual({
      title: 'Поток 1',
      status: 'advanced',
      enrolledAt: ENROLLED,
      endedAt: ENDED,
    });
  });

  test('ушедший: причина отдаётся, конца участия нет — дата ухода не хранится', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, {
        status: 'abandoned',
        cause: 'by_mentor',
        enrolledAt: ENROLLED,
        endedAt: ENDED,
      }),
    ]);

    const { row } = await dataOf(world);

    expect(row).toStrictEqual({
      title: 'Поток 1',
      status: 'abandoned',
      cause: 'by_mentor',
      enrolledAt: ENROLLED,
    });
  });

  test('поток не найден — названия нет', async () => {
    const { title: _title, ...lost } = studyRow(1, { enrolledAt: ENROLLED });
    const world = new ProfileWorld().withStudy([lost]);

    const { row } = await dataOf(world);

    expect(row).toStrictEqual({ status: 'active', enrolledAt: ENROLLED });
  });
});

describe('окно «Студенчество» — итоги', () => {
  test('итоги домена идут как есть', async () => {
    const summary = {
      since: ENROLLED,
      lastStudyAt: ENDED,
      studyDays: 41,
      rhythm: { periodWeeks: 14, activeWeeks: 11, longestStreak: 6 },
    };
    const world = new ProfileWorld().withStudy([studyRow(1)], summary);

    const data = await dataOf(world);

    expect(data).toMatchObject(summary);
  });

  test('поля итогов без данных не отдаются', async () => {
    const world = new ProfileWorld().withStudy([studyRow(1)], {
      since: ENROLLED,
    });

    const data = await dataOf(world);

    expect(data.since).toBe(ENROLLED);
    expect(Object.keys(data)).not.toContain('lastStudyAt');
    expect(Object.keys(data)).not.toContain('studyDays');
    expect(Object.keys(data)).not.toContain('rhythm');
  });

  test('итоги — только на первой карточке', async () => {
    const world = new ProfileWorld().withStudy([studyRow(1), studyRow(2)], {
      since: ENROLLED,
      studyDays: 3,
    });

    const data = await dataOf(world, 1);

    expect(data).toStrictEqual({
      row: {
        title: 'Поток 2',
        status: 'active',
        enrolledAt: studyRow(2).enrolledAt,
      },
      index: 1,
      total: 2,
    });
  });

  test('участий нет: карточки нет, итогов нет', async () => {
    const data = await dataOf(new ProfileWorld());

    expect(data).toStrictEqual({ index: 0, total: 0 });
  });
});

describe('окно «Студенчество» — листание', () => {
  const world = () =>
    new ProfileWorld().withStudy([studyRow(1), studyRow(2), studyRow(3)]);

  test.each([
    [0, 'Поток 1', 0],
    [2, 'Поток 3', 2],
    [9, 'Поток 3', 2],
  ] as const)(
    'страница %p — карточка «%s», номер %p из трёх',
    async (page, title, index) => {
      const data = await dataOf(world(), page);

      expect(data.row?.title).toBe(title);
      expect(data.index).toBe(index);
      expect(data.total).toBe(3);
    },
  );

  test.each([
    [0, ['next']],
    [1, ['prev', 'next']],
    [2, ['prev']],
  ] as const)('карточка %p — кнопки листания %p', async (page, shown) => {
    const screen = await open(world().kit(), page);

    expect(
      screen
        .view()
        .actions.map((action) => action.name)
        .filter((name) => name === 'prev' || name === 'next'),
    ).toEqual([...shown]);
  });

  test.each([
    ['prev', 0],
    ['next', 2],
  ] as const)(
    '«%s» со второй карточки — тот же экран, тот же userId, страница %p',
    async (action, page) => {
      const screen = await open(world().kit(), 1);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(movedTo('profileStudy', { userId: OWNER, page }));
    },
  );
});
