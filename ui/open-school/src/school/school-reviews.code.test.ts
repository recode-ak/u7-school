import { describe, expect, test } from 'bun:test';
import { ListScopeReviewsUcDef } from '@u7-scl/domain/peer-review/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { type AnyUseCaseDef, CoreErrors, ErrorDef, err, ok } from 'dmg-core';
import type { ScreenInstance } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { OpenSchoolCodes } from '../open-school-codes';
import { OpenSchoolUiSetDef } from '../open-school-ui.set';
import { SCHOOL_FACTS } from './school-facts.test-kit';
import { SchoolReviewsScreenDef } from './school-reviews.screen';

// Код отзывов о школе: каждая страница читает потоки школы, отзывы
// студентов о менторах и имена двух людей показанной карточки; `page` —
// параметр адреса, больше последней — последняя; отказ любого чтения —
// отказ экрана (своих `catches` нет).

const HUB_ID = 'openSchoolUi/school/schoolHub';
const REVIEWS_ID = 'openSchoolUi/school/schoolReviews';
const trace = requestTrace('r-act');

const STREAM_1 = '11111111-1111-4111-8111-111111111111';
const STREAM_2 = '22222222-2222-4222-8222-222222222222';
const MENTOR_1 = '33333333-3333-4333-8333-333333333333';
const STUDENT_1 = '44444444-4444-4444-8444-444444444444';
const MENTOR_2 = '55555555-5555-4555-8555-555555555555';
const STUDENT_2 = '66666666-6666-4666-8666-666666666666';

const STREAMS = [
  { uuid: STREAM_1, schoolId: SCHOOL_FACTS.id, title: 'JS Core — Поток 1' },
  { uuid: STREAM_2, schoolId: SCHOOL_FACTS.id, title: 'JS Core — Поток 2' },
];

const NAMES: Record<string, string> = {
  [MENTOR_1]: 'Алексей Ментор',
  [STUDENT_1]: 'Иван Студент',
  [MENTOR_2]: 'Мария Ментор',
  [STUDENT_2]: 'Олег Студент',
};

const AT = Date.UTC(2026, 8, 20, 10, 0);

/** Отзыв студента о менторе в потоке `scopeId`. */
const review = (i: number, authorId: string, scopeId = STREAM_1) => ({
  reviewId: `r-${i}`,
  scopeId,
  authorId,
  direction: 'student_mentor' as const,
  authorOutcome: 'completed_passed' as const,
  text: `Отзыв номер ${i}`,
  createdAt: AT + i * 86_400_000,
});

type Group = {
  readonly recipientId: string;
  readonly reviews: readonly ReturnType<typeof review>[];
};

/** Три отзыва одному ментору — листание 1/3, 2/3, 3/3. */
const THREE: readonly Group[] = [
  {
    recipientId: MENTOR_1,
    reviews: [review(1, STUDENT_1), review(2, STUDENT_1), review(3, STUDENT_1)],
  },
];

/** Исполнитель с ответами трёх UC; `names` — известные профили. */
const kitOf = (
  groups: readonly Group[] = THREE,
  opts: { streams?: typeof STREAMS; names?: Record<string, string> } = {},
) => {
  const kit = new RuntimeKit(
    OpenSchoolCodes.of(SCHOOL_FACTS),
    OpenSchoolUiSetDef,
  );
  const names = opts.names ?? NAMES;
  kit.ucs
    .answer(ListStreamsUcDef, ok(opts.streams ?? STREAMS))
    .answer(ListScopeReviewsUcDef, (call) =>
      ok({
        scopeIds: (call.input as { scopeIds: string[] }).scopeIds,
        recipients: groups,
      }),
    )
    .answer(GetUsersByIdsUcDef, (call) =>
      ok(
        (call.input as { userIds: string[] }).userIds
          .filter((id) => names[id] !== undefined)
          .map((id) => ({ uuid: id, name: names[id] })),
      ),
    );
  return kit;
};

const openPage = (kit: RuntimeKit, page: number) =>
  kit.runtime.open(SchoolReviewsScreenDef.at({ page }), RuntimeKit.options());

const refuse = (kit: RuntimeKit, uc: AnyUseCaseDef) => {
  const denied = CoreErrors.ACCESS_DENIED.make({
    rule: 'allowAll',
    denyMessage: 'Нет доступа.',
  });
  kit.ucs.answer(uc, err(ErrorDef.serialize(denied)));
};

const available = (instance: ScreenInstance) =>
  instance
    .view()
    .actions.filter((action) => action.availability.kind === 'available')
    .map((action) => action.name)
    .sort();

describe('отзывы о школе — чтения', () => {
  test('отзывов нет — пусто, вызовы listStreams по школе и listScopeReviews по её потокам', async () => {
    const kit = kitOf([]);

    const view = (await openPage(kit, 0)).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({ index: 0, total: 0 });
    expect(kit.ucs.calls).toEqual([
      {
        module: 'stream',
        uc: 'listStreams',
        input: { schoolId: SCHOOL_FACTS.id },
        requestId: 'r-open',
      },
      {
        module: 'peer-review',
        uc: 'listScopeReviews',
        input: {
          scopeIds: [STREAM_1, STREAM_2],
          filter: { direction: 'student_mentor' },
        },
        requestId: 'r-open',
      },
    ]);
  });

  test('потоков у школы нет — пусто, listScopeReviews не вызывается', async () => {
    const kit = kitOf(THREE, { streams: [] });

    const view = (await openPage(kit, 0)).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({ index: 0, total: 0 });
    expect(kit.ucs.names()).toEqual(['listStreams']);
  });

  test('одна карточка — ментор, автор, исход, поток, дата и текст', async () => {
    const kit = kitOf([
      { recipientId: MENTOR_1, reviews: [review(1, STUDENT_1)] },
    ]);

    const view = (await openPage(kit, 0)).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({
      review: {
        mentor: 'Алексей Ментор',
        author: 'Иван Студент',
        authorOutcome: 'completed_passed',
        stream: 'JS Core — Поток 1',
        createdAt: AT + 86_400_000,
        text: 'Отзыв номер 1',
      },
      index: 0,
      total: 1,
    });
  });

  test('getUsersByIds — только ментор и автор показанной карточки', async () => {
    const kit = kitOf([
      { recipientId: MENTOR_1, reviews: [review(1, STUDENT_1)] },
      { recipientId: MENTOR_2, reviews: [review(2, STUDENT_2, STREAM_2)] },
    ]);

    await openPage(kit, 1);

    const users = kit.ucs.calls.filter((call) => call.uc === 'getUsersByIds');
    expect(users).toEqual([
      {
        module: 'user',
        uc: 'getUsersByIds',
        input: { userIds: [MENTOR_2, STUDENT_2] },
        requestId: 'r-open',
      },
    ]);
  });

  test('порядок карточек — как в выходе UC: группы по адресатам, внутри по порядку', async () => {
    const kit = kitOf([
      { recipientId: MENTOR_1, reviews: [review(1, STUDENT_1)] },
      { recipientId: MENTOR_2, reviews: [review(2, STUDENT_2, STREAM_2)] },
    ]);

    const view = (await openPage(kit, 1)).view();

    expect(view.data).toEqual({
      review: {
        mentor: 'Мария Ментор',
        author: 'Олег Студент',
        authorOutcome: 'completed_passed',
        stream: 'JS Core — Поток 2',
        createdAt: AT + 2 * 86_400_000,
        text: 'Отзыв номер 2',
      },
      index: 1,
      total: 2,
    });
  });

  test('неизвестные имена — поля mentor и author не заданы', async () => {
    const kit = kitOf(
      [{ recipientId: MENTOR_1, reviews: [review(1, STUDENT_1)] }],
      {
        names: {},
      },
    );

    const view = (await openPage(kit, 0)).view();
    const card = (view.data as { review?: Record<string, unknown> }).review;

    expect(view.status).toBe('ready');
    expect(card).toStrictEqual({
      authorOutcome: 'completed_passed',
      stream: 'JS Core — Поток 1',
      createdAt: AT + 86_400_000,
      text: 'Отзыв номер 1',
    });
  });

  test('номер страницы больше последней — последняя карточка, index фактический', async () => {
    const kit = kitOf();

    const view = (await openPage(kit, 7)).view();

    expect(view.data).toEqual(expect.objectContaining({ index: 2, total: 3 }));
    expect((view.data as { review?: { text: string } }).review?.text).toBe(
      'Отзыв номер 3',
    );
  });

  test('каждая страница читает заново: повторное открытие — повторные вызовы UC', async () => {
    const kit = kitOf();

    await openPage(kit, 0);
    await openPage(kit, 1);

    expect(
      kit.ucs.names().filter((name) => name === 'listScopeReviews'),
    ).toEqual(['listScopeReviews', 'listScopeReviews']);
  });
});

describe('отзывы о школе — отказ чтения', () => {
  for (const [name, uc] of [
    ['listStreams', ListStreamsUcDef],
    ['listScopeReviews', ListScopeReviewsUcDef],
    ['getUsersByIds', GetUsersByIdsUcDef],
  ] as const) {
    test(`отказ ${name} — экран refused с кодом отказа`, async () => {
      const kit = kitOf();
      refuse(kit, uc);

      const view = (await openPage(kit, 0)).view();

      expect(view.status).toBe('refused');
      expect(view.refusal?.code).toBe('ACCESS_DENIED');
      expect(view.refusal?.caught).toBe(false);
    });
  }
});

describe('отзывы о школе — листание и возврат', () => {
  test('одна карточка — «Пред.» и «След.» недоступны, «Назад в школу» доступно', async () => {
    const kit = kitOf([
      { recipientId: MENTOR_1, reviews: [review(1, STUDENT_1)] },
    ]);

    expect(available(await openPage(kit, 0))).toEqual(['hub']);
  });

  test('отзывов нет — доступно только «Назад в школу»', async () => {
    expect(available(await openPage(kitOf([]), 0))).toEqual(['hub']);
  });

  test('первая из трёх — «След.» доступно, «Пред.» нет', async () => {
    expect(available(await openPage(kitOf(), 0))).toEqual(['hub', 'next']);
  });

  test('средняя из трёх — доступны «Пред.» и «След.»', async () => {
    expect(available(await openPage(kitOf(), 1))).toEqual([
      'hub',
      'next',
      'prev',
    ]);
  });

  test('последняя из трёх — «Пред.» доступно, «След.» нет', async () => {
    expect(available(await openPage(kitOf(), 2))).toEqual(['hub', 'prev']);
  });

  test('«След.» — moved на страницу + 1', async () => {
    const reviews = await openPage(kitOf(), 1);

    const outcome = await reviews.act({ action: 'next', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: REVIEWS_ID, params: { page: 2 } },
    });
  });

  test('«Пред.» — moved на страницу − 1', async () => {
    const reviews = await openPage(kitOf(), 1);

    const outcome = await reviews.act({ action: 'prev', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: REVIEWS_ID, params: { page: 0 } },
    });
  });

  test('номер больше последней — «Пред.» листает от фактического номера', async () => {
    const reviews = await openPage(kitOf(), 7);

    const outcome = await reviews.act({ action: 'prev', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: REVIEWS_ID, params: { page: 1 } },
    });
  });

  test('«Назад в школу» — moved на хаб', async () => {
    const reviews = await openPage(kitOf(), 0);

    const outcome = await reviews.act({ action: 'hub', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: HUB_ID, params: {} },
    });
  });
});
