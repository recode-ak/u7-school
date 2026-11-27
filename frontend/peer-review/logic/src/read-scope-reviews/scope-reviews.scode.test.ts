import { describe, expect, test } from 'bun:test';
import {
  ListScopeReviewsUcDef,
  REVIEW_TEXT_MAX_LENGTH,
  type ReviewDirection,
  type StudentOutcome,
} from '@u7-scl/domain/peer-review/contract';
import { StreamErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ScopeReviewsScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  PEER_A,
  PEER_B,
  ReviewWorld,
  refuse,
  STREAM_1,
  STREAM_TITLE,
  SUBJECT,
  SUBJECT_2,
} from '../peer-review-campaigns.test-kit';
import { PeerReviewTestSet } from '../peer-review-test-set.test-kit';
import { ScopeReviewsScreenCode } from './scope-reviews.scode';

// Код отзывов потока S07: страницы целыми отзывами по бюджету текста и числу
// отзывов (константы кода экрана), внутри страницы — группы по адресатам в
// порядке выхода UC; роли считает код из `direction`; имена читаются одним
// запросом только по людям страницы. Поток читается первым: отказ — отказ
// экрана без чтения отзывов. Листание — свой адрес, «К потоку» — выход.

const trace = requestTrace('r-act');

const SCREEN = 'openSchoolUi/peer-review/scopeReviews';
const STREAM_MISSING = '00000000-0000-4000-8000-0000000d0099';
const AT = Date.UTC(2026, 10, 20, 10);

const BUDGET = ScopeReviewsScreenCode.PAGE_TEXT_BUDGET;
const MAX_REVIEWS = ScopeReviewsScreenCode.PAGE_MAX_REVIEWS;

type Scope = DataOf<typeof ScopeReviewsScreenDef>;

/** Отзыв в ответе `listScopeReviews`; что не задано — студент о студенте. */
type ReviewSpec = {
  readonly authorId?: string;
  readonly direction?: ReviewDirection;
  readonly authorOutcome?: StudentOutcome;
  readonly text?: string;
};

type GroupSpec = {
  readonly recipientId: string;
  readonly reviews: readonly ReviewSpec[];
};

let counter = 0;

const snapshot = (spec: ReviewSpec) => {
  counter += 1;
  return {
    reviewId: `00000000-0000-4000-8000-0000000e${String(counter).padStart(4, '0')}`,
    scopeId: STREAM_1,
    authorId: spec.authorId ?? PEER_A,
    direction: spec.direction ?? 'student_student',
    ...(spec.authorOutcome === undefined
      ? {}
      : { authorOutcome: spec.authorOutcome }),
    text: spec.text ?? `Отзыв номер ${counter}, текст вымышленный.`,
    createdAt: AT + counter * 60_000,
  };
};

/** Исполнитель: мир отвечает за поток и имена, список отзывов — из `groups`. */
const kitOf = (groups: readonly GroupSpec[], world = new ReviewWorld()) => {
  const kit = world.serve(new RuntimeKit(PeerReviewTestSet.codes()));
  kit.ucs.answer(ListScopeReviewsUcDef, (call) =>
    ok({
      scopeIds: (call.input as { scopeIds: string[] }).scopeIds,
      recipients: groups.map((group) => ({
        recipientId: group.recipientId,
        reviews: group.reviews.map(snapshot),
      })),
    }),
  );
  return kit;
};

const denied = () =>
  refuse(
    CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
  );

const openPage = (kit: RuntimeKit, page = 0, streamId = STREAM_1) =>
  kit.runtime.open(
    ScopeReviewsScreenDef.at({ streamId, page }),
    RuntimeKit.options(),
  );

type Opened = Awaited<ReturnType<typeof openPage>>;

/** Данные готового экрана: отказ загрузки роняет тест до разбора данных. */
const dataOf = (screen: Opened) => {
  expect(screen.view().status).toBe('ready');
  return screen.view().data as Scope;
};

const available = (screen: Opened) =>
  screen
    .view()
    .actions.filter((action) => action.availability.kind === 'available')
    .map((action) => action.name)
    .sort();

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Текст отзыва заданной длины с меткой в начале: по метке видно, где он лёг. */
const textOf = (mark: string, length: number) =>
  `[${mark}]`.padEnd(length, 'я');

/** Все страницы: от нулевой до `pages` из её данных. */
const allPages = async (kit: RuntimeKit): Promise<Scope[]> => {
  const first = dataOf(await openPage(kit, 0));
  const rest = await Promise.all(
    Array.from({ length: first.pages - 1 }, (_, i) => openPage(kit, i + 1)),
  );
  return [first, ...rest.map(dataOf)];
};

const textsOf = (data: Scope) =>
  data.groups.flatMap((group) => group.reviews.map((review) => review.text));

/** Один адресат, по отзыву на каждый текст. */
const oneGroup = (texts: readonly string[]): GroupSpec[] => [
  {
    recipientId: PEER_B,
    reviews: texts.map((text) => ({ text })),
  },
];

describe('отзывы потока — константы раскладки', () => {
  // Предусловие сценария «отзыв длиннее бюджета — своя страница».
  test('бюджет страницы меньше предельного отзыва', () => {
    expect(BUDGET).toBeLessThan(REVIEW_TEXT_MAX_LENGTH);
  });
});

describe('отзывы потока — чтения и отказы', () => {
  test('потока нет — экран refused с кодом NOT_FOUND потока, отзывы и имена не читаются', async () => {
    const kit = kitOf(oneGroup(['Короткий отзыв про поток.']));

    const view = (await openPage(kit, 0, STREAM_MISSING)).view();

    expect(view.status).toBe('refused');
    expect(view.refusal?.code).toBe(StreamErrors.NOT_FOUND.code);
    expect(kit.ucs.names()).toEqual(['getStream']);
  });

  test('getStream получает поток из адреса, название потока — в данных', async () => {
    const kit = kitOf(oneGroup(['Короткий отзыв про поток.']));

    const data = dataOf(await openPage(kit));

    expect(data.title).toBe(STREAM_TITLE);
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM_1 },
    ]);
  });

  test('listScopeReviews — только потоком из адреса, без фильтра', async () => {
    const kit = kitOf(oneGroup(['Короткий отзыв про поток.']));

    await openPage(kit);

    const calls = callsOf(kit, 'listScopeReviews');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.input).toEqual({ scopeIds: [STREAM_1] });
  });

  test('порядок чтений: поток, отзывы, имена', async () => {
    const kit = kitOf(oneGroup(['Короткий отзыв про поток.']));

    await openPage(kit);

    expect(kit.ucs.names()).toEqual([
      'getStream',
      'listScopeReviews',
      'getUsersByIds',
    ]);
  });

  test('отказ listScopeReviews — экран refused, имена не читаются', async () => {
    const kit = kitOf([]);
    kit.ucs.answer(ListScopeReviewsUcDef, denied());

    const view = (await openPage(kit)).view();

    expect(view.status).toBe('refused');
    expect(view.refusal?.code).toBe('ACCESS_DENIED');
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test('отказ getUsersByIds — экран refused', async () => {
    const kit = kitOf(oneGroup(['Короткий отзыв про поток.']));
    kit.ucs.answer(GetUsersByIdsUcDef, denied());

    const view = (await openPage(kit)).view();

    expect(view.status).toBe('refused');
    expect(view.refusal?.code).toBe('ACCESS_DENIED');
  });
});

describe('отзывы потока — пусто', () => {
  test('отзывов нет — groups пуст, одна страница, имена не читаются', async () => {
    const kit = kitOf([]);

    const data = dataOf(await openPage(kit));

    expect(data).toEqual({
      title: STREAM_TITLE,
      page: 0,
      pages: 1,
      groups: [],
    });
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test('отзывов нет — «След.» и «Пред.» скрыты, «К потоку» доступно', async () => {
    const screen = await openPage(kitOf([]));

    expect(available(screen)).toEqual(['toStream']);
  });
});

describe('отзывы потока — группы и роли', () => {
  test('группы — в порядке выхода UC, отзывы внутри — в порядке группы', async () => {
    const kit = kitOf([
      {
        recipientId: PEER_B,
        reviews: [
          { text: 'Первый отзыв Марии.' },
          { text: 'Второй отзыв Марии.' },
        ],
      },
      {
        recipientId: MENTOR,
        reviews: [{ text: 'Единственный отзыв ментору.' }],
      },
    ]);

    const data = dataOf(await openPage(kit));

    expect(data.groups.map((group) => group.name)).toEqual([
      'Мария Одногруппникова',
      'Алексей Ментор',
    ]);
    expect(
      data.groups.map((group) => group.reviews.map((review) => review.text)),
    ).toEqual([
      ['Первый отзыв Марии.', 'Второй отзыв Марии.'],
      ['Единственный отзыв ментору.'],
    ]);
  });

  test.each([
    ['student_mentor', 'mentor', 'student'],
    ['mentor_student', 'student', 'mentor'],
    ['student_student', 'student', 'student'],
  ] as const)(
    'направление %s — адресат %s, автор %s',
    async (direction, recipientRole, authorRole) => {
      const kit = kitOf([
        {
          recipientId: PEER_B,
          reviews: [{ direction, text: 'Отзыв по роли.' }],
        },
      ]);

      const [group] = dataOf(await openPage(kit)).groups;

      expect(group?.role).toBe(recipientRole);
      expect(group?.reviews[0]?.authorRole).toBe(authorRole);
    },
  );

  test('автор-студент — исход передан как есть; автор-ментор — исхода нет', async () => {
    const kit = kitOf([
      {
        recipientId: SUBJECT,
        reviews: [
          {
            authorId: PEER_A,
            direction: 'student_student',
            authorOutcome: 'completed_not_passed',
            text: 'Отзыв студента студенту.',
          },
          {
            authorId: MENTOR,
            direction: 'mentor_student',
            text: 'Отзыв ментора студенту.',
          },
        ],
      },
    ]);

    const [group] = dataOf(await openPage(kit)).groups;

    expect(group?.reviews[0]?.authorOutcome).toBe('completed_not_passed');
    expect(group?.reviews[1]).not.toHaveProperty('authorOutcome');
  });

  test('имена адресата и автора — из getUsersByIds', async () => {
    const kit = kitOf([
      {
        recipientId: MENTOR,
        reviews: [{ authorId: SUBJECT, direction: 'student_mentor' }],
      },
    ]);

    const [group] = dataOf(await openPage(kit)).groups;

    expect(group?.name).toBe('Алексей Ментор');
    expect(group?.reviews[0]?.author).toBe('Иван Студентов');
  });

  test('профилей нет — полей name и author нет вовсе', async () => {
    const world = new ReviewWorld();
    world.names.clear();
    const kit = kitOf(
      [{ recipientId: MENTOR, reviews: [{ authorId: SUBJECT }] }],
      world,
    );

    const [group] = dataOf(await openPage(kit)).groups;

    expect(group).not.toHaveProperty('name');
    expect(group?.reviews[0]).not.toHaveProperty('author');
  });

  test('getUsersByIds — один вызов, только люди показанной страницы', async () => {
    const texts = Array.from({ length: MAX_REVIEWS }, (_, i) =>
      textOf(String(i), 20),
    );
    const kit = kitOf([
      {
        recipientId: PEER_B,
        reviews: texts.map((text) => ({ authorId: PEER_A, text })),
      },
      {
        recipientId: MENTOR,
        reviews: [{ authorId: SUBJECT, text: 'Отзыв на второй странице.' }],
      },
    ]);

    await openPage(kit, 1);

    const calls = callsOf(kit, 'getUsersByIds');
    expect(calls).toHaveLength(1);
    const [input] = calls.map((call) => call.input as { userIds: string[] });
    const ids = input?.userIds ?? [];
    expect([...new Set(ids)].sort()).toEqual([MENTOR, SUBJECT].sort());
    expect(ids).not.toContain(PEER_A);
    expect(ids).not.toContain(PEER_B);
  });
});

describe('отзывы потока — раскладка по страницам', () => {
  test('два отзыва в бюджет — одна страница; третий не помещается — вторая страница', async () => {
    const length = Math.floor(BUDGET * 0.4);
    const kit = kitOf(
      oneGroup([textOf('a', length), textOf('b', length), textOf('c', length)]),
    );

    const pages = await allPages(kit);

    expect(pages.map((page) => page.pages)).toEqual([2, 2]);
    expect(pages.map((page) => textsOf(page).length)).toEqual([2, 1]);
  });

  test('сумма длин ровно в бюджет — одна страница; на знак больше — две', async () => {
    const half = Math.floor(BUDGET / 2);
    const fits = kitOf(
      oneGroup([textOf('a', half), textOf('b', BUDGET - half)]),
    );
    const over = kitOf(
      oneGroup([textOf('a', half), textOf('b', BUDGET - half + 1)]),
    );

    expect((await allPages(fits)).map((page) => textsOf(page).length)).toEqual([
      2,
    ]);
    expect((await allPages(over)).map((page) => textsOf(page).length)).toEqual([
      1, 1,
    ]);
  });

  test('отзыв предельной длины — на своей странице, соседи отдельно', async () => {
    const kit = kitOf(
      oneGroup([
        textOf('a', 20),
        textOf('b', REVIEW_TEXT_MAX_LENGTH),
        textOf('c', 20),
      ]),
    );

    const pages = await allPages(kit);

    expect(pages.map((page) => textsOf(page).length)).toEqual([1, 1, 1]);
    expect(textsOf(pages[1] as Scope)[0]).toHaveLength(REVIEW_TEXT_MAX_LENGTH);
  });

  test('отзыв длиннее бюджета первым в списке — страница его одного', async () => {
    const kit = kitOf(oneGroup([textOf('a', BUDGET + 1), textOf('b', 20)]));

    const pages = await allPages(kit);

    expect(pages.map((page) => textsOf(page).length)).toEqual([1, 1]);
  });

  test('коротких на один больше предела — страницы «предел + 1»', async () => {
    const kit = kitOf(
      oneGroup(
        Array.from({ length: MAX_REVIEWS + 1 }, (_, i) =>
          textOf(String(i), 20),
        ),
      ),
    );

    const pages = await allPages(kit);

    expect(pages.map((page) => textsOf(page).length)).toEqual([MAX_REVIEWS, 1]);
  });

  test('ровно предел коротких — одна страница', async () => {
    const kit = kitOf(
      oneGroup(
        Array.from({ length: MAX_REVIEWS }, (_, i) => textOf(String(i), 20)),
      ),
    );

    const pages = await allPages(kit);

    expect(pages).toHaveLength(1);
    expect(textsOf(pages[0] as Scope)).toHaveLength(MAX_REVIEWS);
  });

  test('каждый отзыв — ровно на одной странице, порядок UC сохранён', async () => {
    const lengths = [900, 20, 1700, 1700, 40, 3000, 20, 20, 600, 2000, 20];
    const groups: GroupSpec[] = [
      {
        recipientId: PEER_B,
        reviews: lengths
          .slice(0, 5)
          .map((length, i) => ({ text: textOf(`b${i}`, length) })),
      },
      {
        recipientId: MENTOR,
        reviews: lengths
          .slice(5)
          .map((length, i) => ({ text: textOf(`m${i}`, length) })),
      },
    ];
    const expected = groups.flatMap((group) =>
      group.reviews.map((review) => review.text ?? ''),
    );
    const kit = kitOf(groups);

    const pages = await allPages(kit);

    expect(pages.flatMap((page) => textsOf(page))).toEqual(expected);
    for (const page of pages) {
      expect(textsOf(page).length).toBeLessThanOrEqual(MAX_REVIEWS);
    }
  });

  test('группа, разрезанная границей страницы, — на обеих страницах с одной шапкой адресата', async () => {
    const kit = kitOf([
      {
        recipientId: PEER_B,
        reviews: Array.from({ length: MAX_REVIEWS + 1 }, (_, i) => ({
          text: textOf(String(i), 20),
        })),
      },
    ]);

    const pages = await allPages(kit);

    expect(pages).toHaveLength(2);
    for (const page of pages) {
      expect(page.groups).toHaveLength(1);
      expect(page.groups[0]?.name).toBe('Мария Одногруппникова');
      expect(page.groups[0]?.role).toBe('student');
    }
    expect(pages[0]?.groups[0]?.reviews).toHaveLength(MAX_REVIEWS);
    expect(pages[1]?.groups[0]?.reviews).toHaveLength(1);
  });

  test('границы страницы между группами — группа целиком на следующей странице', async () => {
    const kit = kitOf([
      {
        recipientId: PEER_B,
        reviews: Array.from({ length: MAX_REVIEWS }, (_, i) => ({
          text: textOf(String(i), 20),
        })),
      },
      { recipientId: SUBJECT_2, reviews: [{ text: textOf('z', 20) }] },
    ]);

    const pages = await allPages(kit);

    expect(pages.map((page) => page.groups.map((group) => group.name))).toEqual(
      [['Мария Одногруппникова'], ['Ольга Студентова']],
    );
  });

  test('номер страницы и их число — в данных', async () => {
    const kit = kitOf(
      oneGroup(
        Array.from({ length: MAX_REVIEWS + 1 }, (_, i) =>
          textOf(String(i), 20),
        ),
      ),
    );

    const pages = await allPages(kit);

    expect(pages.map((page) => [page.page, page.pages])).toEqual([
      [0, 2],
      [1, 2],
    ]);
  });

  test('номер за концом — последняя страница, page фактический', async () => {
    const kit = kitOf(
      oneGroup(
        Array.from({ length: MAX_REVIEWS + 1 }, (_, i) =>
          textOf(String(i), 20),
        ),
      ),
    );

    const data = dataOf(await openPage(kit, 99));

    expect(data.page).toBe(1);
    expect(data.pages).toBe(2);
    expect(textsOf(data)).toHaveLength(1);
  });
});

describe('отзывы потока — листание и выход', () => {
  const threePages = () =>
    kitOf(
      oneGroup([textOf('a', BUDGET), textOf('b', BUDGET), textOf('c', BUDGET)]),
    );

  test('первая из трёх — «След.» и «К потоку»', async () => {
    expect(available(await openPage(threePages(), 0))).toEqual([
      'next',
      'toStream',
    ]);
  });

  test('средняя из трёх — «Пред.», «След.» и «К потоку»', async () => {
    expect(available(await openPage(threePages(), 1))).toEqual([
      'next',
      'prev',
      'toStream',
    ]);
  });

  test('последняя из трёх — «Пред.» и «К потоку»', async () => {
    expect(available(await openPage(threePages(), 2))).toEqual([
      'prev',
      'toStream',
    ]);
  });

  test('одна страница — только «К потоку»', async () => {
    const kit = kitOf(oneGroup(['Единственный короткий отзыв.']));

    expect(available(await openPage(kit))).toEqual(['toStream']);
  });

  test('«След.» — moved на тот же поток и страницу + 1', async () => {
    const screen = await openPage(threePages(), 1);

    const outcome = await screen.act({ action: 'next', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: SCREEN, params: { streamId: STREAM_1, page: 2 } },
    });
  });

  test('«Пред.» — moved на тот же поток и страницу − 1', async () => {
    const screen = await openPage(threePages(), 1);

    const outcome = await screen.act({ action: 'prev', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: SCREEN, params: { streamId: STREAM_1, page: 0 } },
    });
  });

  test('номер за концом — «Пред.» листает от фактического номера', async () => {
    const screen = await openPage(threePages(), 99);

    const outcome = await screen.act({ action: 'prev', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: SCREEN, params: { streamId: STREAM_1, page: 1 } },
    });
  });

  test('«К потоку» — выход toStream с потоком из адреса', async () => {
    const screen = await openPage(threePages(), 1);

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({
      kind: 'exited',
      exit: 'toStream',
      data: { streamId: STREAM_1 },
    });
  });
});
