import { describe, expect, test } from 'bun:test';
import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  type UserMentoringRow,
} from '@u7-scl/domain/stream/contract';
import { ProfileMentoringScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import {
  mentoringRow,
  OWNER,
  ProfileWorld,
  refuse,
  reviewOf,
  STREAM_START,
} from '../profile-world.test-kit';

// Код окна «Менторство»: обязательное чтение `getUserMentoring` — ровно
// один раз; отзывы о человеке (`listReviewsAbout`) декоративны: из них
// берётся только число отзывов студентов о нём как о менторе. Статусы
// потоков — по порядку набор, идёт, завершён, архив, нулевые не отдаются;
// конец периода — только когда завершены все потоки. Идентичностей
// студентов и идентификаторов потоков в данных нет. Слова — вид окна.

type Data = DataOf<typeof ProfileMentoringScreenDef>;

/** Потоков, которые окно показывает строками; остальные — числом. */
const SHOWN = 5;

const FINISHED = Date.UTC(2026, 5, 20, 10);
const LATER = Date.UTC(2026, 11, 20, 10);

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileMentoringScreenDef.at({ userId: OWNER }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld): Promise<Data> =>
  (await open(world.kit())).view().data as Data;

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

describe('окно «Менторство» — итоги по потокам', () => {
  test('потоков всего — число строк домена', async () => {
    const data = await dataOf(new ProfileWorld().withMentoring(rowsOf(3)));

    expect(data.total).toBe(3);
  });

  test('статусы — по порядку набор, идёт, завершён, архив; нулевой (завершён) не отдаётся', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { status: 'archived' }),
      mentoringRow(3, { status: 'active' }),
      mentoringRow(4, { status: 'active' }),
      mentoringRow(5, { status: 'enrollment' }),
    ]);

    const data = await dataOf(world);

    expect(data.byStatus).toStrictEqual([
      { status: 'enrollment', count: 1 },
      { status: 'active', count: 2 },
      { status: 'archived', count: 1 },
    ]);
  });

  test('начало периода — старт самого раннего потока', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { startDate: STREAM_START + 100_000 }),
      mentoringRow(2, { startDate: STREAM_START }),
      mentoringRow(3, { startDate: STREAM_START + 50_000 }),
    ]);

    const data = await dataOf(world);

    expect(data.since).toBe(STREAM_START);
  });

  test('конец периода — последнее завершение, когда завершены все потоки', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { status: 'completed', completedAt: FINISHED }),
      mentoringRow(2, { status: 'completed', completedAt: LATER }),
    ]);

    const data = await dataOf(world);

    expect(data.until).toBe(LATER);
  });

  test('есть поток, который ещё идёт, — конца периода нет', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { status: 'completed', completedAt: FINISHED }),
      mentoringRow(2, { status: 'active' }),
    ]);

    const data = await dataOf(world);

    expect(Object.keys(data)).not.toContain('until');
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

  test('потоков нет: всё пусто, периода и людей нет', async () => {
    const data = await dataOf(new ProfileWorld());

    expect(data).toStrictEqual({
      total: 0,
      byStatus: [],
      outcomes: [],
      streams: { rows: [], more: 0 },
    });
  });
});

describe('окно «Менторство» — строки потоков', () => {
  test('строка: название, статус, старт, конец, участники и исходы; идентификатора потока нет', async () => {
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

    expect(data.streams.rows).toStrictEqual([
      {
        title: 'Поток 1',
        status: 'completed',
        startDate: STREAM_START,
        completedAt: FINISHED,
        students: 3,
        outcomes: [...outcomes],
      },
    ]);
  });

  test('поток не завершён — конца нет', async () => {
    const world = new ProfileWorld().withMentoring([
      mentoringRow(1, { status: 'active' }),
    ]);

    const data = await dataOf(world);

    expect(Object.keys(data.streams.rows[0] ?? {})).not.toContain(
      'completedAt',
    );
  });

  test.each([
    [SHOWN, 0],
    [SHOWN + 1, 1],
  ] as const)('потоков %p: строк пять, «ещё» %p', async (count, more) => {
    const data = await dataOf(new ProfileWorld().withMentoring(rowsOf(count)));

    expect(data.streams.rows.map((row) => row.title)).toEqual(
      rowsOf(SHOWN).map((row) => row.title),
    );
    expect(data.streams.more).toBe(more);
  });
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
