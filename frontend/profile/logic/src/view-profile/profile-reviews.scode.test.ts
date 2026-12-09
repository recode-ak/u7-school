import { describe, expect, test } from 'bun:test';
import {
  GetReviewOccasionsUcDef,
  GetUserReviewStatsUcDef,
  ListMyReviewsUcDef,
  ListReviewsAboutUcDef,
} from '@u7-scl/domain/peer-review/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfileReviewsScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf, ScreenInstance } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  campaignIdOf,
  movedTo,
  OWNER,
  ProfileWorld,
  refuse,
  reviewOf,
  SETTLED_AT,
  STREAM_START,
  streamIdOf,
  subjectContext,
  VIEWER,
} from '../profile-world.test-kit';

// Код экрана «Отзывы»: свои отзывы (без `userId` или со своим) читаются
// `listMyReviews`, чужие — `listReviewsAbout`; список новые сверху, как его
// отдаёт домен. Показан один отзыв: номер больше последнего — последний.
// Повод, потоки и имена читаются только для показанного отзыва. Счётчики
// шапки (`getUserReviewStats`) и поток (`getStream`) декоративны, остальные
// чтения — отказ экрана. Листание — `prev`/`next` на тот же экран с тем же
// `userId`. Тексты и ряд листания — `profile-reviews.view.test.ts`.

const trace = requestTrace('r-act');

type Data = DataOf<typeof ProfileReviewsScreenDef>;

type Params = { readonly userId?: string; readonly page: number };

/** Три отзыва о человеке в порядке домена: новые сверху. */
const THREE = [reviewOf(3), reviewOf(2), reviewOf(1)];

const worldOf = (reviews = THREE) =>
  new ProfileWorld().withMyReviews(reviews).withReviewsAbout(reviews);

/** Открыть экран глазами `subject`: адрес — `params`. */
const open = (kit: RuntimeKit, subject: string, params: Params) =>
  kit.runtime.open(
    ProfileReviewsScreenDef.at(params),
    RuntimeKit.options(subjectContext(subject)),
  );

const own = (kit: RuntimeKit, page = 0) => open(kit, OWNER, { page });

const other = (kit: RuntimeKit, page = 0) =>
  open(kit, VIEWER, { userId: OWNER, page });

const dataOf = (screen: ScreenInstance): Data => screen.view().data as Data;

const available = (screen: ScreenInstance) =>
  screen
    .view()
    .actions.filter((action) => action.availability.kind === 'available')
    .map((action) => action.name)
    .sort();

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('«Отзывы» — чьи отзывы', () => {
  test.each([
    ['без userId', { page: 0 }],
    ['userId — свой же', { userId: OWNER, page: 0 }],
  ] as const)(
    '%s: свои — listMyReviews без фильтра, owner',
    async (_title, params) => {
      const kit = worldOf().kit();

      const screen = await open(kit, OWNER, params);

      expect(dataOf(screen).owner).toBe(true);
      expect(callsOf(kit, ListMyReviewsUcDef.name).map((c) => c.input)).toEqual(
        [{}],
      );
      expect(callsOf(kit, ListReviewsAboutUcDef.name)).toEqual([]);
    },
  );

  test('чужие — listReviewsAbout по userId, не owner', async () => {
    const kit = worldOf().kit();

    const screen = await other(kit);

    expect(dataOf(screen).owner).toBe(false);
    expect(
      callsOf(kit, ListReviewsAboutUcDef.name).map((c) => c.input),
    ).toEqual([{ userId: OWNER }]);
    expect(callsOf(kit, ListMyReviewsUcDef.name)).toEqual([]);
  });
});

describe('«Отзывы» — показанный отзыв', () => {
  test.each([
    ['первая страница', 0, 0, 'Отзыв номер 3'],
    ['вторая страница', 1, 1, 'Отзыв номер 2'],
    ['номер больше последнего — последний', 7, 2, 'Отзыв номер 1'],
  ] as const)('%s: index %p, текст «%s»', async (_title, page, index, text) => {
    const screen = await other(worldOf().kit(), page);

    expect(dataOf(screen)).toMatchObject({ index, total: 3 });
    expect(dataOf(screen).review?.text).toBe(text);
  });

  test('повод, поток и имена читаются только для показанного отзыва', async () => {
    const kit = worldOf().kit();

    await other(kit, 1);

    expect(
      callsOf(kit, GetReviewOccasionsUcDef.name).map((c) => c.input),
    ).toEqual([{ campaignIds: [campaignIdOf(2)] }]);
    expect(callsOf(kit, 'getStream').map((c) => c.input)).toEqual([
      { streamId: streamIdOf(2) },
    ]);
    expect(callsOf(kit, GetUsersByIdsUcDef.name)).toHaveLength(1);
  });

  test('карточка собрана из отзыва, повода, имён и потока', async () => {
    const screen = await other(worldOf([reviewOf(1)]).kit());

    expect(dataOf(screen).review).toStrictEqual({
      occasion: {
        context: 'stream_fate',
        stream: 'JS Core — Поток 1',
        mentor: 'Алексей Ментор',
        studiedFrom: STREAM_START,
        settledAt: SETTLED_AT,
      },
      writtenAt: reviewOf(1).createdAt,
      author: {
        name: 'Иван Студент',
        role: 'student',
        status: 'completed_passed',
      },
      recipient: { name: 'Марина Иванова', role: 'mentor' },
      text: 'Отзыв номер 1',
    });
  });
});

describe('«Отзывы» — пусто', () => {
  test.each([
    ['свои', true],
    ['чужие', false],
  ] as const)(
    '%s: отзыва нет, одно чтение списка, ни повода, ни имён, ни потока',
    async (_title, isOwner) => {
      const kit = worldOf([]).kit();

      const screen = await (isOwner ? own(kit) : other(kit));

      expect(screen.view().status).toBe('ready');
      expect(dataOf(screen)).toMatchObject({
        owner: isOwner,
        index: 0,
        total: 0,
      });
      expect(Object.keys(dataOf(screen))).not.toContain('review');
      for (const uc of ['getReviewOccasions', 'getUsersByIds', 'getStream']) {
        expect(callsOf(kit, uc)).toEqual([]);
      }
    },
  );
});

describe('«Отзывы» — шапка и поток', () => {
  test('счётчики человека: число потоков из getUserReviewStats по цели', async () => {
    const kit = worldOf().withReviews(3, 2).kit();

    const screen = await other(kit);

    expect(dataOf(screen).streams).toBe(2);
    expect(
      callsOf(kit, GetUserReviewStatsUcDef.name).map((c) => c.input),
    ).toEqual([{ userId: OWNER }]);
  });

  test('свои отзывы: счётчики — по субъекту', async () => {
    const kit = worldOf().kit();

    await own(kit);

    expect(
      callsOf(kit, GetUserReviewStatsUcDef.name).map((c) => c.input),
    ).toEqual([{ userId: OWNER }]);
  });

  test('getUserReviewStats отказал — экран готов, потоков в шапке нет, дефекта нет', async () => {
    const kit = worldOf().kit();
    kit.ucs.answer(
      GetUserReviewStatsUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const screen = await other(kit);

    expect(screen.view().status).toBe('ready');
    expect(Object.keys(dataOf(screen))).not.toContain('streams');
    expect(dataOf(screen).total).toBe(3);
    expect(kit.faults).toEqual([]);
  });

  test('поток не найден — экран готов, карточка без названия потока и начала учёбы', async () => {
    const kit = worldOf([reviewOf(1)])
      .withStream(undefined)
      .kit();

    const screen = await other(kit);

    expect(screen.view().status).toBe('ready');
    expect(dataOf(screen).review?.occasion).toStrictEqual({
      context: 'stream_fate',
      mentor: 'Алексей Ментор',
      settledAt: SETTLED_AT,
    });
    expect(kit.faults).toEqual([]);
  });
});

describe('«Отзывы» — отказ чтения', () => {
  test.each([
    ['listMyReviews', ListMyReviewsUcDef, true],
    ['listReviewsAbout', ListReviewsAboutUcDef, false],
    ['getReviewOccasions', GetReviewOccasionsUcDef, true],
    ['getUsersByIds', GetUsersByIdsUcDef, true],
  ] as const)('отказ %s — отказ экрана', async (_name, def, isOwner) => {
    const kit = worldOf().kit();
    kit.ucs.answer(def, refuse(CoreErrors.SERVER_INTERNAL.make()));

    const screen = await (isOwner ? own(kit) : other(kit));

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });
});

describe('«Отзывы» — листание', () => {
  test.each([
    ['единственный отзыв', [reviewOf(1)], 0, []],
    ['первый из трёх', THREE, 0, ['next']],
    ['средний из трёх', THREE, 1, ['next', 'prev']],
    ['последний из трёх', THREE, 2, ['prev']],
    ['отзывов нет', [], 0, []],
  ] as const)('%s: доступны %p', async (_title, reviews, page, names) => {
    const screen = await other(worldOf([...reviews]).kit(), page);

    expect(available(screen)).toEqual([...names]);
  });

  test.each([
    ['next', 2],
    ['prev', 0],
  ] as const)(
    'свои, вторая из трёх: «%s» — тот же экран на страницу %p, без userId',
    async (action, page) => {
      const screen = await own(worldOf().kit(), 1);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(movedTo('profileReviews', { page }));
    },
  );

  test.each([
    ['next', 2],
    ['prev', 0],
  ] as const)(
    'чужие, вторая из трёх: «%s» — на страницу %p с тем же userId',
    async (action, page) => {
      const screen = await other(worldOf().kit(), 1);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual(
        movedTo('profileReviews', { userId: OWNER, page }),
      );
    },
  );

  test('номер больше последнего — «Пред.» листает от фактического номера', async () => {
    const screen = await other(worldOf().kit(), 7);

    const outcome = await screen.act({ action: 'prev', revision: 1, trace });

    expect(outcome).toEqual(
      movedTo('profileReviews', { userId: OWNER, page: 1 }),
    );
  });
});
