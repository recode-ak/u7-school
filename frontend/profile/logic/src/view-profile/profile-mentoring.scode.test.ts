import { describe, expect, test } from 'bun:test';
import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  type UserMentoringRow,
} from '@u7-scl/domain/stream/contract';
import { ProfileMentoringScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  mentoringRow,
  movedTo,
  OWNER,
  ProfileWorld,
  refuse,
  reviewOf,
  STREAM_START,
} from '../profile-world.test-kit';

// Код окна «Менторство»: обязательное чтение `getUserMentoring` — ровно
// один раз; отзывы о человеке (`listReviewsAbout`) декоративны: из них
// берётся только число отзывов студентов о нём как о менторе. Карточка —
// поток номер `page` в порядке домена (за концом — последний); итоги за все
// потоки (люди, исходы, отзывы) — на первой карточке. Идентичностей
// студентов и идентификаторов потоков в данных нет. Слова — вид окна.

type Data = DataOf<typeof ProfileMentoringScreenDef>;

const trace = requestTrace('r-act');

const FINISHED = Date.UTC(2026, 5, 20, 10);

const open = (kit: RuntimeKit, page = 0) =>
  kit.runtime.open(
    ProfileMentoringScreenDef.at({ userId: OWNER, page }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld, page = 0): Promise<Data> =>
  (await open(world.kit(), page)).view().data as Data;

const rowsOf = (count: number): UserMentoringRow[] =>
  Array.from({ length: count }, (_, n) => mentoringRow(n + 1));

describe('окно «Менторство» — чтения', () => {
  test('getUserMentoring и listReviewsAbout — по одному разу, с userId адреса', async () => {
    const kit = new ProfileWorld().withMentoring(rowsOf(2)).kit();

    await open(kit);

    expect(
      kit.ucs.calls
        .filter((call) =>
          ['getUserMentoring', 'listReviewsAbout'].includes(call.uc),
        )
        .map((call) => [call.uc, call.input])
        .sort(),
    ).toStrictEqual([
      ['getUserMentoring', { userId: OWNER }],
      ['listReviewsAbout', { userId: OWNER }],
    ]);
  });

  test('отказ getUserMentoring — отказ экрана', async () => {
    const kit = new ProfileWorld().withMentoring(rowsOf(1)).kit();
    kit.ucs.answer(
      GetUserMentoringUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const view = (await open(kit)).view();

    expect(view).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });
});

describe('окно «Менторство» — итоги на первой карточке', () => {
  test('потоков всего — число строк домена', async () => {
    const data = await dataOf(new ProfileWorld().withMentoring(rowsOf(3)));

    expect(data.total).toBe(3);
  });

  test('люди и исходы — итоги домена как есть', async () => {
    const outcomes = [
      { status: 'advanced', count: 8 },
      { status: 'abandoned', cause: 'voluntary', count: 2 },
    ] as const;
    const world = new ProfileWorld().withMentoring(rowsOf(2), {
      people: 10,
      outcomes: [...outcomes],
    });

    const data = await dataOf(world);

    expect(data.people).toBe(10);
    expect(data.outcomes).toStrictEqual([...outcomes]);
  });

  test('на второй карточке итогов нет: ни людей, ни исходов, ни отзывов', async () => {
    const world = new ProfileWorld()
      .withMentoring(rowsOf(2), {
        people: 10,
        outcomes: [{ status: 'advanced', count: 8 }],
      })
      .withReviewsAbout([reviewOf(1, { direction: 'student_mentor' })]);

    const data = await dataOf(world, 1);

    expect(data).toStrictEqual({
      row: {
        title: 'Поток 2',
        status: 'completed',
        startDate: STREAM_START,
        students: 3,
        outcomes: [],
      },
      index: 1,
      total: 2,
      outcomes: [],
    });
  });

  test('потоков нет: карточки нет, людей нет', async () => {
    const data = await dataOf(new ProfileWorld());

    expect(data).toStrictEqual({ index: 0, total: 0, outcomes: [] });
  });
});

describe('окно «Менторство» — карточка потока', () => {
  test('название, статус, старт, конец, участники и исходы; идентификатора потока нет', async () => {
    const outcomes = [{ status: 'advanced', count: 3 }] as const;
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, {
        status: 'completed',
        completedAt: FINISHED,
        students: 3,
        outcomes: [...outcomes],
      }),
    ]);

    const data = await dataOf(world);

    expect(data.row).toStrictEqual({
      title: 'Поток 1',
      status: 'completed',
      startDate: STREAM_START,
      completedAt: FINISHED,
      students: 3,
      outcomes: [...outcomes],
    });
  });

  test('поток не завершён — конца нет', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { status: 'active' }),
    ]);

    const data = await dataOf(world);

    expect(Object.keys(data.row ?? {})).not.toContain('completedAt');
  });
});

describe('окно «Менторство» — листание', () => {
  test('номер за концом — последний поток', async () => {
    const data = await dataOf(new ProfileWorld().withMentoring(rowsOf(3)), 7);

    expect(data.row?.title).toBe('Поток 3');
    expect(data.index).toBe(2);
  });

  test.each([
    [0, ['next']],
    [1, ['prev', 'next']],
    [2, ['prev']],
  ] as const)('карточка %p — кнопки листания %p', async (page, shown) => {
    const screen = await open(
      new ProfileWorld().withMentoring(rowsOf(3)).kit(),
      page,
    );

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
      const screen = await open(
        new ProfileWorld().withMentoring(rowsOf(3)).kit(),
        1,
      );

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(
        movedTo('profileMentoring', { userId: OWNER, page }),
      );
    },
  );
});

describe('окно «Менторство» — отзывы о человеке как о менторе', () => {
  test('считаются только отзывы студентов о менторе', async () => {
    const world = new ProfileWorld()
      .withMentoring(rowsOf(1))
      .withReviewsAbout([
        reviewOf(1, { direction: 'student_mentor' }),
        reviewOf(2, { direction: 'mentor_student' }),
        reviewOf(3, { direction: 'student_student' }),
        reviewOf(4, { direction: 'student_mentor' }),
      ]);

    const data = await dataOf(world);

    expect(data.reviewsAsMentor).toBe(2);
  });

  test('отзывов как о менторе нет — поля нет', async () => {
    const world = new ProfileWorld()
      .withMentoring(rowsOf(1))
      .withReviewsAbout([reviewOf(1, { direction: 'mentor_student' })]);

    const data = await dataOf(world);

    expect(Object.keys(data)).not.toContain('reviewsAsMentor');
  });

  test('отказ listReviewsAbout — окно открыто, поля нет, дефекта нет', async () => {
    const kit = new ProfileWorld().withMentoring(rowsOf(1)).kit();
    kit.ucs.answer(
      ListReviewsAboutUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(Object.keys(screen.view().data as Data)).not.toContain(
      'reviewsAsMentor',
    );
    expect(kit.faults).toEqual([]);
  });
});
