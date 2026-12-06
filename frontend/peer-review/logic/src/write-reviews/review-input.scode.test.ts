import { describe, expect, test } from 'bun:test';
import {
  CreateReviewUcDef,
  REVIEW_TEXT_MAX_LENGTH,
  REVIEW_TEXT_MIN_LENGTH,
  ReviewCampaignErrors,
  ReviewErrors,
} from '@u7-scl/domain/peer-review/contract';
import { ReviewInputScreenDef } from '@u7-scl/ui';
import { CoreErrors, type DomainError } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  campaignId,
  MENTOR,
  NAMES,
  PEER_A,
  PEER_B,
  ReviewWorld,
  refuse,
  SCREEN,
  STREAM_1,
  STREAM_TITLE,
  SUBJECT,
} from '../peer-review-campaigns.test-kit';
import { PeerReviewTestSet } from '../peer-review-test-set.test-kit';

// Код ввода отзыва: адрес недоверенный — первым читаются адресаты, отказ
// даёт `missing`; `getMyReview` читается только при `hasMyReview`. Текст
// набирают сразу, действие `write` — основное: пределы длины проверяет схема
// поля до вызова UC, исход `sent` (новый отзыв) или `updated` (перезапись),
// три отказа окна и адресата перехвачены и ведут на свой адрес (перечитывание).

const trace = requestTrace('r-act');

const CLOSED_TEXT = '⌛ Возможность написать отзыв уже закрыта.';
const CURRENT = 'Помогал разбираться с асинхронностью, спасибо за терпение.';

type Input = DataOf<typeof ReviewInputScreenDef>;

const kitOf = (world: ReviewWorld) =>
  world.serve(new RuntimeKit(PeerReviewTestSet.codes()));

const openInput = (kit: RuntimeKit, id: string, recipientId = PEER_A) =>
  kit.runtime.open(
    ReviewInputScreenDef.at({ campaignId: id, recipientId }),
    RuntimeKit.options(),
  );

type Opened = Awaited<ReturnType<typeof openInput>>;

/** Данные готового экрана: отказ загрузки роняет тест до разбора данных. */
const dataOf = (screen: Opened) => {
  expect(screen.view().status).toBe('ready');
  return screen.view().data as Input;
};

const actionNames = (screen: Opened) =>
  screen
    .view()
    .actions.map((action) => action.name)
    .sort();

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const write = (screen: Opened, text: string) =>
  screen.act({ action: 'write', input: { text }, revision: 1, trace });

const textOf = (length: number) => 'а'.repeat(length);

describe('ввод отзыва — данные', () => {
  test('новый отзыв — данные адресата и кампании, getMyReview не вызван', async () => {
    const world = new ReviewWorld();
    const id = world.add({ subjectOutcome: 'dropped' });
    const kit = kitOf(world);

    const screen = await openInput(kit, id, PEER_A);

    expect(dataOf(screen)).toEqual({
      status: 'open',
      review: {
        title: STREAM_TITLE,
        context: 'stream_fate',
        myRole: 'subject',
        recipientRole: 'student',
        name: NAMES[PEER_A],
        subjectOutcome: 'dropped',
      },
    });
    expect(callsOf(kit, 'getMyReview')).toEqual([]);
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM_1 },
    ]);
    expect(actionNames(screen)).toEqual(['guide', 'hub', 'write']);
  });

  test('перезапись — currentText из getMyReview по кампании и адресату', async () => {
    const world = new ReviewWorld();
    const id = world.add({
      recipients: [{ userId: MENTOR }, { userId: PEER_A, hasMyReview: true }],
    });
    world.write(id, PEER_A, CURRENT);
    const kit = kitOf(world);

    const screen = await openInput(kit, id, PEER_A);

    expect(dataOf(screen).status).toBe('open');
    expect(dataOf(screen).review?.currentText).toBe(CURRENT);
    expect(callsOf(kit, 'getMyReview').map((call) => call.input)).toEqual([
      { campaignId: id, recipientId: PEER_A },
    ]);
  });

  test('hasMyReview, но getMyReview found: false — обычный ввод без currentText', async () => {
    const world = new ReviewWorld();
    const id = world.add({
      recipients: [{ userId: MENTOR }, { userId: PEER_A, hasMyReview: true }],
    });
    const kit = kitOf(world);

    const screen = await openInput(kit, id, PEER_A);

    expect(callsOf(kit, 'getMyReview')).toHaveLength(1);
    expect(dataOf(screen).status).toBe('open');
    expect(dataOf(screen).review?.currentText).toBeUndefined();
  });

  test.each([
    ['ментору потока', MENTOR, 'mentor'],
    ['одногруппнику', PEER_A, 'student'],
  ] as const)(
    'адресат — %s: recipientRole %s',
    async (_who, recipientId, role) => {
      const world = new ReviewWorld();
      const id = world.add();

      const screen = await openInput(kitOf(world), id, recipientId);

      expect(dataOf(screen).review?.recipientRole).toBe(role);
    },
  );

  test('автор — ментор, адресат — субъект окна: recipientRole student, myRole mentor', async () => {
    const world = new ReviewWorld();
    const id = world.add({
      myRole: 'mentor',
      subjectOutcome: 'dropped',
      recipients: [{ userId: SUBJECT }],
    });

    const screen = await openInput(kitOf(world), id, SUBJECT);

    expect(dataOf(screen).review).toMatchObject({
      myRole: 'mentor',
      recipientRole: 'student',
      name: NAMES[SUBJECT],
      subjectOutcome: 'dropped',
    });
  });
});

describe('ввод отзыва — состояния', () => {
  test('адресата нет в списке окна — noRecipient, написать нельзя, getMyReview не вызван', async () => {
    const world = new ReviewWorld();
    const id = world.add({
      recipients: [{ userId: MENTOR }, { userId: PEER_A }],
    });
    const kit = kitOf(world);

    const screen = await openInput(kit, id, PEER_B);

    expect(dataOf(screen).status).toBe('noRecipient');
    expect(actionNames(screen)).toEqual(['hub']);
    expect(callsOf(kit, 'getMyReview')).toEqual([]);
  });

  test('кампании нет (NOT_FOUND) — missing, остальные чтения не вызваны, доступен только hub', async () => {
    const kit = kitOf(new ReviewWorld());

    const screen = await openInput(kit, campaignId(77));

    expect(dataOf(screen)).toEqual({ status: 'missing' });
    expect(actionNames(screen)).toEqual(['hub']);
    for (const uc of ['getMyReview', 'getStream', 'getUsersByIds']) {
      expect(callsOf(kit, uc)).toEqual([]);
    }
  });

  test('чужая кампания (ACCESS_DENIED) — тот же missing', async () => {
    const world = new ReviewWorld();
    const id = world.add();
    world.deny(id);
    const kit = kitOf(world);

    const screen = await openInput(kit, id);

    expect(screen.view().status).toBe('ready');
    expect(dataOf(screen)).toEqual({ status: 'missing' });
    expect(actionNames(screen)).toEqual(['hub']);
    for (const uc of ['getMyReview', 'getStream', 'getUsersByIds']) {
      expect(callsOf(kit, uc)).toEqual([]);
    }
  });

  test('адресаты есть, живой кампании в «моих» нет при daysLeft > 0 — missing', async () => {
    const world = new ReviewWorld();
    const id = world.add();
    world.hideCard(id);

    const screen = await openInput(kitOf(world), id);

    expect(dataOf(screen)).toEqual({ status: 'missing' });
    expect(actionNames(screen)).toEqual(['hub']);
  });

  test('daysLeft 0 — closed без данных: guide скрыт, hub доступен', async () => {
    const world = new ReviewWorld();
    const id = world.add({ daysLeft: 0 });

    const screen = await openInput(kitOf(world), id);

    expect(dataOf(screen)).toEqual({ status: 'closed' });
    expect(actionNames(screen)).toEqual(['hub', 'write']);
  });

  test.each([
    ['open', undefined, { kind: 'available' }],
    ['closed', { daysLeft: 0 }, { kind: 'disabled', text: CLOSED_TEXT }],
    ['missing', 'deny', undefined],
    ['noRecipient', 'stranger', undefined],
  ] as const)('доступность write при %s', async (_status, setup, expected) => {
    const world = new ReviewWorld();
    const id = world.add(
      typeof setup === 'object'
        ? setup
        : { recipients: [{ userId: MENTOR }, { userId: PEER_A }] },
    );
    if (setup === 'deny') world.deny(id);
    const recipientId = setup === 'stranger' ? PEER_B : PEER_A;

    const screen = await openInput(kitOf(world), id, recipientId);

    const write = actionOf(screen, 'write');
    expect(write?.availability).toEqual(expected);
  });
});

describe('ввод отзыва — поле текста', () => {
  test('действие write: поле «Отзыв» с подсказкой смысла и пределами длины, без секрета и примера', async () => {
    const world = new ReviewWorld();
    const screen = await openInput(kitOf(world), world.add());

    const action = actionOf(screen, 'write');

    expect(action?.fields).toMatchObject([
      {
        name: 'text',
        label: 'Отзыв',
        kind: 'string',
        optional: false,
        hint: 'Конкретно: что помогло, что можно улучшить',
        limits: {
          minLength: REVIEW_TEXT_MIN_LENGTH,
          maxLength: REVIEW_TEXT_MAX_LENGTH,
        },
      },
    ]);
    expect(action?.fields?.[0]).not.toHaveProperty('secret');
    expect(action?.fields?.[0]).not.toHaveProperty('example');
  });
});

describe('ввод отзыва — «Написать»', () => {
  test('новый отзыв — createReview с campaignId и recipientId из адреса, text из входа; исход sent', async () => {
    const world = new ReviewWorld();
    const id = world.add();
    const kit = kitOf(world);
    const screen = await openInput(kit, id, PEER_A);

    const outcome = await write(screen, CURRENT);

    expect(outcome).toEqual({ kind: 'exited', exit: 'sent' });
    expect(callsOf(kit, 'createReview').map((call) => call.input)).toEqual([
      { campaignId: id, recipientId: PEER_A, text: CURRENT },
    ]);
  });

  test('перезапись — исход updated', async () => {
    const world = new ReviewWorld();
    const id = world.add({
      recipients: [{ userId: MENTOR }, { userId: PEER_A, hasMyReview: true }],
    });
    world.write(id, PEER_A, CURRENT);
    const screen = await openInput(kitOf(world), id, PEER_A);

    const outcome = await write(screen, 'Новый текст отзыва, чуть подробнее.');

    expect(outcome).toEqual({ kind: 'exited', exit: 'updated' });
  });

  test.each([
    [
      REVIEW_TEXT_MIN_LENGTH - 1,
      `Отзыв — от ${REVIEW_TEXT_MIN_LENGTH} символов. Напиши чуть подробнее.`,
    ],
    [
      REVIEW_TEXT_MAX_LENGTH + 1,
      `Спасибо за развёрнутость, но лимит — ${REVIEW_TEXT_MAX_LENGTH} символов. Пожалуйста, сократи отзыв.`,
    ],
  ])(
    'текст из %d знаков — rejected с заметкой схемы поля, UC не вызван',
    async (length, note) => {
      const world = new ReviewWorld();
      const id = world.add();
      const kit = kitOf(world);
      const screen = await openInput(kit, id);

      const outcome = await write(screen, textOf(length));

      expect(outcome).toEqual({
        kind: 'rejected',
        issues: [{ field: 'text', text: note }],
      });
      expect(callsOf(kit, 'createReview')).toEqual([]);
    },
  );

  test.each([REVIEW_TEXT_MIN_LENGTH, REVIEW_TEXT_MAX_LENGTH])(
    'текст из %d знаков — принят, createReview вызван',
    async (length) => {
      const world = new ReviewWorld();
      const id = world.add();
      const kit = kitOf(world);
      const screen = await openInput(kit, id);

      const outcome = await write(screen, textOf(length));

      expect(outcome).toEqual({ kind: 'exited', exit: 'sent' });
      expect(callsOf(kit, 'createReview')).toHaveLength(1);
    },
  );
});

describe('ввод отзыва — отказы UC', () => {
  const caught: readonly [
    string,
    (id: string) => DomainError,
    (world: ReviewWorld, id: string) => void,
    Input,
  ][] = [
    [
      'REVIEW_WINDOW_CLOSED',
      (id) => ReviewErrors.WINDOW_CLOSED.make({ campaignId: id, expiresAt: 1 }),
      (world, id) => world.close(id),
      { status: 'closed' },
    ],
    [
      'REVIEW_RECIPIENT_NOT_ALLOWED',
      (id) =>
        ReviewErrors.RECIPIENT_NOT_ALLOWED.make({
          campaignId: id,
          authorId: SUBJECT,
          recipientId: PEER_A,
        }),
      (world, id) => world.setRecipients(id, [{ userId: MENTOR }]),
      { status: 'noRecipient' },
    ],
    [
      'REVIEW_CAMPAIGN_NOT_FOUND',
      (id) => ReviewCampaignErrors.NOT_FOUND.make({ campaignId: id }),
      (world, id) => world.remove(id),
      { status: 'missing' },
    ],
  ];

  test.each(caught)(
    'перехваченный отказ %s — stayed на свой адрес, перечитывание показывает новое состояние',
    async (_code, make, change, expected) => {
      const world = new ReviewWorld();
      const id = world.add();
      const kit = kitOf(world);
      kit.ucs.answer(CreateReviewUcDef, refuse(make(id)));
      const screen = await openInput(kit, id);
      change(world, id);

      const outcome = await write(screen, CURRENT);

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(callsOf(kit, 'getCampaignRecipients')).toHaveLength(2);
      expect(dataOf(screen)).toEqual(expected);
    },
  );

  test('прочий отказ (ACCESS_DENIED) — refused без перехвата: вид отказа беседы', async () => {
    const world = new ReviewWorld();
    const id = world.add();
    const kit = kitOf(world);
    kit.ucs.answer(
      CreateReviewUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );
    const screen = await openInput(kit, id);

    const outcome = await write(screen, CURRENT);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('ввод отзыва — переходы', () => {
  test('guide — справка', async () => {
    const world = new ReviewWorld();
    const screen = await openInput(kitOf(world), world.add());

    const outcome = await screen.act({ action: 'guide', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: SCREEN.guide, params: {} },
    });
  });

  test('hub — хаб с первой страницы', async () => {
    const world = new ReviewWorld();
    const screen = await openInput(kitOf(world), world.add());

    const outcome = await screen.act({ action: 'hub', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: SCREEN.hub, params: { page: 0 } },
    });
  });
});
