import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  CreateReviewUcDef,
  PeerReviewModuleDef,
  ReviewCampaignEvents,
  ReviewEvents,
} from '@u7-scl/domain/peer-review/contract';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { AnyEventDef } from 'dmg-core';
import { expectOk, testTrace } from 'dmg-core/testing';
import * as v from 'valibot';
import { BridgeWorld } from '../helpers/bridge-world';
import { envelopeOf } from '../helpers/envelope-of';
import {
  completeStudent,
  dropStudent,
  makeStudentActive,
} from '../helpers/student-fate';
import type { TestApp } from '../helpers/test-app';
import { type UiChatPerson, UiChatWorld } from '../helpers/ui-chat-world';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// Уведомления отзывов на `dmg-ui` (Ф4 трека peer-review-dmg-ui): субъекту
// окна судьбы и менторам потока — приглашение ссылкой на кампанию беседы,
// адресату первого отзыва — «новый отзыв» ссылкой на отзывы потока.
// Доставку проверяем по чату `MemoryBotApi`. «Ровно одно, не старым
// механизмом» — на `BridgeWorld` (старого контроллера нет),
// «ничего не придёт» — по тишине `QUIET_MS`. Повтор конверта не проверяем:
// это отсев беседы (D-UI-56).

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'; // «JS Core — Поток 2»
const STREAM_TITLE = 'JS Core — Поток 2';
const STUDENT_ID = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1'; // запись студента Марины в потоке
const SUBJECT_TG = 1007; // «Марина» — субъект новой кампании
const SUBJECT_USER_ID = '77777777-7777-4777-8777-777777777777';
const MENTOR_TG = 1004; // «Алексей» — ментор потока и адресат
const MENTOR_USER_ID = '44444444-4444-4444-4444-444444444444';
const ANDREY_TG = 1003; // «Андрей» — соученик Марины
const ANDREY_USER_ID = '33333333-3333-3333-3333-333333333333';
const DROPPED_TG = 1008; // «Олег» — соученик, в тесте «забросил»
const DROPPED_STUDENT_ID = 'f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2';
const NEVER_STARTED_TG = 1012; // «Новичок»: зачислен и не завершил ни одного шага
const NEVER_STARTED_PERSON_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NEVER_STARTED_STUDENT_ID = 'f9f9f9f9-f9f9-49f9-89f9-f9f9f9f9f9f9';
/** Поток и профиль, которых нет в мире: состав потока и субъект недоступны. */
const LOST_STREAM_ID = 'dead0001-0000-4000-8000-000000000001';
const LOST_USER_ID = 'dead0002-0000-4000-8000-000000000002';

const INVITE_LINK = 'Окно отзывов';
const REVIEWS_LINK = '💬 Отзывы потока';
const NEW_REVIEW = 'У тебя новый отзыв';
/** Шапка приглашения — и у прежнего приглашения старого механизма, и у уведомления беседы. */
const INVITE_TITLE = 'Отзывы по потоку';

const REVIEW_TEXT = 'Ментор объяснял терпеливо и по делу.';

/** Кнопка итога студенту («Что дальше?» из `streams`): к приглашению на итог приходит и она. */
const WHAT_NEXT = '🤔 Что дальше?';

/** Дошли оба сообщения на итог: приглашение окна отзывов и итог модуля. */
const outcomeArrived = (person: {
  lines(): readonly {
    text: string;
    keyboard: readonly (readonly { text: string }[])[];
  }[];
}) =>
  person.lines().some((line) => line.text.includes(INVITE_TITLE)) &&
  person
    .lines()
    .some((line) => line.keyboard.flat().some((b) => b.text === WHAT_NEXT));

/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/**
 * Текст приглашения ментору: по нему отличаем приглашение от уведомления
 * потока об уходе — на уход студента ментору приходят оба.
 */
const MENTOR_INVITE = 'поделись наблюдениями';

/**
 * Строка чата с текстом `marker`; нет — ошибка. Ментору на уход студента
 * приходят два уведомления (приглашение отзывов и потока об уходе), поэтому
 * проверяем найденную строку, а не последнее сообщение чата.
 */
const lineWith = (person: Pick<UiChatPerson, 'lines'>, marker: string) => {
  const line = person.lines().find((l) => l.text.includes(marker));
  if (line === undefined) throw new Error(`нет строки «${marker}»`);
  return line;
};

/** Мир `core-education` плюс студент, который так и не начал обучение. */
const NEVER_STARTED_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-never-started',
  description: 'Мир с зачисленным студентом без единого шага',
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    {
      key: 'newbie',
      uuid: NEVER_STARTED_PERSON_ID,
      name: 'Новичок',
      telegramId: NEVER_STARTED_TG,
      roles: ['GUEST'],
      registeredAt: 'T-5d',
    },
  ],
  students: [
    ...(CORE_EDUCATION_WORLD.students ?? []),
    {
      key: 'student-newbie-s2',
      uuid: NEVER_STARTED_STUDENT_ID,
      personKey: 'newbie',
      streamKey: 'stream-2-active',
      enrolledAt: 'T-5d',
      status: 'enrolled',
      steps: [],
    },
  ],
};

/** Событие домена в шину приложения конвертом — как его доставила бы шина. */
function publish<E extends AnyEventDef>(
  app: TestApp,
  event: E,
  payload: v.InferInput<E['payload']>,
): void {
  app.eventBus.publish(
    envelopeOf(event, v.parse(event.payload, payload) as never, {
      eventId: crypto.randomUUID(),
      occurredAt: Date.now(),
      aggregateId: crypto.randomUUID(),
    }),
  );
}

/** Записи хранилища кампаний стенда (проверка «кампания не создана/одна»). */
async function storedCampaigns(
  app: TestApp,
): Promise<Array<{ uuid: string; scopeId: string; subjectId: string }>> {
  return JSON.parse(
    await Bun.file(app.fixtures.peerReview.campaigns).text(),
  ) as Array<{ uuid: string; scopeId: string; subjectId: string }>;
}

/**
 * Марина завершила поток: ER открывает окно, приглашения уходят субъекту и ментору.
 * Запись Марины в мире уже `advanced` (её читает `equivalence.test.ts`), а
 * `completed` теперь публикуется только при первой постановке исхода —
 * перед итогом возвращаем запись в учёбу в копии стенда.
 */
const completeMarina = async (app: TestApp) => {
  await makeStudentActive(app, STUDENT_ID);
  return completeStudent(app, {
    callerTelegramId: MENTOR_TG,
    streamId: STREAM_ID,
    studentId: STUDENT_ID,
    outcome: 'advanced',
  });
};

/** Кампания субъекта в потоке — после того как ER её создал. */
async function campaignOf(
  app: TestApp,
  subjectId: string,
  streamId = STREAM_ID,
) {
  await waitUntil(
    async () =>
      (await app.reviewCampaignRepo.findBySubject(streamId, subjectId)) !==
      undefined,
  );
  const campaign = await app.reviewCampaignRepo.findBySubject(
    streamId,
    subjectId,
  );
  if (campaign === undefined) throw new Error('кампания не создана');
  return campaign;
}

/** Первая запись отзыва `authorTg` → `recipientId` через `dispatch`: событие `created` — от агрегата. */
async function writeReview(
  app: TestApp,
  args: {
    authorTg: number;
    campaignId: string;
    recipientId: string;
    text: string;
  },
): Promise<void> {
  const author = await app.userByTelegramId(args.authorTg);
  expectOk(
    await app.apiApp.dispatch(
      PeerReviewModuleDef,
      CreateReviewUcDef.command({
        campaignId: args.campaignId,
        recipientId: args.recipientId,
        text: args.text,
      }),
      author,
      testTrace(),
    ),
  );
}

/** Подписи кнопок сообщения. */
const labelsOfLine = (line: {
  keyboard: readonly (readonly { text: string }[])[];
}) => line.keyboard.flat().map((button) => button.text);

/**
 * Только приглашения отзывов: в чате ментора есть и уведомление `streams`
 * об уходе студента (`studentLeft`) — считаются только приглашения.
 */
const invitesOf = <T extends { text: string }>(
  lines: readonly T[],
): readonly T[] =>
  lines.filter((line) => line.text.includes('Отзывы по потоку'));

describe('приглашения окна отзывов (UiChatWorld)', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('pr-invite-chat');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('completeStudent: приглашение Марине и ментору — по одной строке: название потока, тексты по исходу, ссылка «Окно отзывов»', async () => {
    const subject = world.person(SUBJECT_TG);
    const mentor = world.person(MENTOR_TG);

    await completeMarina(world.app);
    await waitUntil(
      () =>
        outcomeArrived(subject) &&
        mentor.lines().some((line) => line.text.includes(INVITE_TITLE)),
    );
    await Bun.sleep(QUIET_MS);

    // Марине на итог приходит ещё «🎓 итог по модулю» (`streams`,
    // `study-outcome.e2e.test.ts`): считаем приглашения, порядок двух
    // сообщений не гарантирован.
    const subjectInvites = invitesOf(subject.lines());
    expect(subjectInvites).toHaveLength(1);
    expect(subjectInvites[0]?.text).toContain(STREAM_TITLE);
    expect(subjectInvites[0]?.text).toContain('Ты завершил обучение');
    expect(subjectInvites[0]?.text).toContain('об одногруппниках и менторе');
    expect(labelsOfLine(subjectInvites[0] ?? { keyboard: [] })).toEqual([
      INVITE_LINK,
    ]);
    expect(subject.lines()).toHaveLength(2);
    expect(mentor.lines()).toHaveLength(1);
    expect(mentor.place().text).toContain(STREAM_TITLE);
    expect(mentor.place().text).toContain(
      'Твой подопечный Марина завершил обучение — выдай ему отзыв',
    );
    expect(mentor.labels()).toEqual([INVITE_LINK]);
  });

  test('ссылка субъекта — кампания: «О ком расскажешь?», три адресата', async () => {
    const subject = world.person(SUBJECT_TG);
    await completeMarina(world.app);
    await waitUntil(() => outcomeArrived(subject));
    await Bun.sleep(QUIET_MS);

    await subject.press(INVITE_LINK);

    // Кампания открывается в сообщении приглашения, а не в последнем чата.
    const campaign = lineWith(subject, 'О ком расскажешь?');
    expect(campaign.text).toContain(STREAM_TITLE);
    const rows = labelsOfLine(campaign).filter(
      (label) =>
        label.startsWith('Одногруппник — ') || label.startsWith('Ментор — '),
    );
    expect(rows).toHaveLength(3);
    expect(rows).toEqual(
      expect.arrayContaining([
        'Одногруппник — Андрей',
        'Одногруппник — Олег',
        'Ментор — Алексей',
      ]),
    );
  });

  test('ссылка ментора — кампания с одним адресатом: подопечным', async () => {
    const mentor = world.person(MENTOR_TG);
    await completeMarina(world.app);
    await waitUntil(() => mentor.lines().length > 0);

    await mentor.press(INVITE_LINK);

    expect(mentor.place().text).toContain(STREAM_TITLE);
    expect(mentor.place().text).toContain('О ком расскажешь?');
    expect(mentor.labels().filter((label) => label.includes(' — '))).toEqual([
      'Студент — Марина',
    ]);
  });

  test('dropStudent: тексты «покинул» — субъекту и ментору', async () => {
    const subject = world.person(DROPPED_TG);
    const mentor = world.person(MENTOR_TG);
    const SUBJECT_MARKER = 'Ты покинул обучение';
    await makeStudentActive(world.app, DROPPED_STUDENT_ID);

    await dropStudent(world.app, {
      studentTelegramId: DROPPED_TG,
      streamId: STREAM_ID,
      studentId: DROPPED_STUDENT_ID,
    });
    await waitUntil(
      () =>
        subject.lines().some((line) => line.text.includes(SUBJECT_MARKER)) &&
        mentor.lines().some((line) => line.text.includes(MENTOR_INVITE)),
    );

    expect(lineWith(subject, SUBJECT_MARKER).text).toContain(
      'поделись впечатлениями о менторе',
    );
    expect(lineWith(mentor, MENTOR_INVITE).text).toContain(
      'Твой подопечный Олег покинул обучение',
    );
  });

  test('повтор судьбы — одна кампания и по одной строке субъекту и ментору', async () => {
    const subject = world.person(SUBJECT_TG);
    const mentor = world.person(MENTOR_TG);
    const fate = {
      studentId: STUDENT_ID,
      userId: SUBJECT_USER_ID,
      streamId: STREAM_ID,
      who: 'self' as const,
      cause: 'voluntary' as const,
    };
    publish(world.app, StudentEvents.abandoned, fate);
    await waitUntil(
      () => subject.lines().length > 0 && mentor.lines().length > 0,
    );

    // Тот же субъект ушёл повторно (дубль доставки или повтор судьбы).
    publish(world.app, StudentEvents.abandoned, fate);
    await Bun.sleep(QUIET_MS);

    expect(subject.lines()).toHaveLength(1);
    expect(invitesOf(mentor.lines())).toHaveLength(1);
    const pair = (await storedCampaigns(world.app)).filter(
      (campaign) =>
        campaign.scopeId === STREAM_ID &&
        campaign.subjectId === SUBJECT_USER_ID,
    );
    expect(pair).toHaveLength(1);
  });

  test('состав потока недоступен — кампании нет, строк нет; следующая судьба с живым потоком доходит', async () => {
    const lost = {
      studentId: STUDENT_ID,
      userId: SUBJECT_USER_ID,
      streamId: LOST_STREAM_ID,
      who: 'self' as const,
      cause: 'voluntary' as const,
    };
    publish(world.app, StudentEvents.abandoned, lost);
    await Bun.sleep(QUIET_MS);

    expect(
      world.api.journal.filter((call) => call.method === 'sendMessage'),
    ).toEqual([]);
    // Тишина — не сбой доставки: судьба того же субъекта в живом потоке доходит.
    publish(world.app, StudentEvents.abandoned, {
      ...lost,
      streamId: STREAM_ID,
    });
    await waitUntil(() => world.person(MENTOR_TG).lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(world.person(SUBJECT_TG).lines()).toHaveLength(1);
    expect(invitesOf(world.person(MENTOR_TG).lines())).toHaveLength(1);
    const campaigns = await storedCampaigns(world.app);
    expect(
      campaigns.filter((campaign) => campaign.scopeId === LOST_STREAM_ID),
    ).toHaveLength(0);
  });

  test('субъект без профиля — приглашение только ментору, имя запасное «студент»', async () => {
    publish(world.app, ReviewCampaignEvents.created, {
      campaignId: crypto.randomUUID(),
      context: 'stream_fate',
      scopeId: STREAM_ID,
      subjectId: LOST_USER_ID,
      mentorId: MENTOR_USER_ID,
      subjectOutcome: 'dropped',
    });
    await waitUntil(() => world.person(MENTOR_TG).lines().length > 0);
    await Bun.sleep(QUIET_MS);

    // Субъекту доставлять некуда; второго приглашения это не отменяет.
    expect(world.person(SUBJECT_TG).lines()).toEqual([]);
    const mentor = world.person(MENTOR_TG);
    expect(mentor.lines()).toHaveLength(1);
    expect(mentor.place().text).toContain(
      'Твой подопечный студент покинул обучение',
    );
    expect(mentor.place().text).toContain('поделись наблюдениями');
  });

  test('потока нет — ни субъекту, ни ментору ничего не приходит; приглашение по живому потоку доходит', async () => {
    const created = (scopeId: string) => ({
      campaignId: crypto.randomUUID(),
      context: 'stream_fate' as const,
      scopeId,
      subjectId: SUBJECT_USER_ID,
      mentorId: MENTOR_USER_ID,
      subjectOutcome: 'completed_passed' as const,
    });
    publish(world.app, ReviewCampaignEvents.created, created(LOST_STREAM_ID));
    await Bun.sleep(QUIET_MS);

    expect(
      world.api.journal.filter((call) => call.method === 'sendMessage'),
    ).toEqual([]);
    // Тишина — не сбой доставки: то же событие по живому потоку доходит.
    publish(world.app, ReviewCampaignEvents.created, created(STREAM_ID));
    await waitUntil(() => world.person(MENTOR_TG).lines().length > 0);
    await Bun.sleep(QUIET_MS);

    expect(world.person(SUBJECT_TG).lines()).toHaveLength(1);
    expect(world.person(MENTOR_TG).lines()).toHaveLength(1);
  });
});

describe('приглашения: исход «не начал» (UiChatWorld)', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create(
      'pr-invite-never-started',
      NEVER_STARTED_WORLD,
    );
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('исход never_started — тексты субъекту и ментору', async () => {
    const subject = world.person(NEVER_STARTED_TG);
    const mentor = world.person(MENTOR_TG);
    const SUBJECT_MARKER = 'так и не начал обучение';

    await dropStudent(world.app, {
      studentTelegramId: NEVER_STARTED_TG,
      streamId: STREAM_ID,
      studentId: NEVER_STARTED_STUDENT_ID,
    });
    await waitUntil(
      () =>
        subject.lines().some((line) => line.text.includes(SUBJECT_MARKER)) &&
        mentor.lines().some((line) => line.text.includes(MENTOR_INVITE)),
    );

    const subjectInvite = lineWith(subject, SUBJECT_MARKER);
    const mentorInvite = lineWith(mentor, MENTOR_INVITE);

    expect(subjectInvite.text).toContain(
      'Ты записался, но так и не начал обучение',
    );
    expect(subjectInvite.text).toContain('расскажи, что остановило');
    expect(mentorInvite.text).toContain(
      'Твой подопечный Новичок покинул обучение',
    );
    expect(mentorInvite.text).toContain('поделись наблюдениями');
  });
});

describe('новый отзыв (UiChatWorld)', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('pr-review-chat');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Окно Марины открыто: кампания записана ER (приглашения здесь не проверяем). */
  async function openWindow(): Promise<string> {
    await completeMarina(world.app);
    return (await campaignOf(world.app, SUBJECT_USER_ID)).uuid;
  }

  const noticesOf = (tg: number) =>
    world
      .person(tg)
      .lines()
      .filter((line) => line.text.includes(NEW_REVIEW));

  test('первая запись — адресату одна строка «автор Марина, твой студент»; перезапись — по-прежнему одна', async () => {
    const campaignId = await openWindow();
    const write = (text: string) =>
      writeReview(world.app, {
        authorTg: SUBJECT_TG,
        campaignId,
        recipientId: MENTOR_USER_ID,
        text,
      });

    await write(REVIEW_TEXT);
    await waitUntil(() => noticesOf(MENTOR_TG).length > 0);
    await Bun.sleep(QUIET_MS);

    expect(noticesOf(MENTOR_TG)).toHaveLength(1);
    expect(noticesOf(MENTOR_TG)[0]?.text).toContain('Марина');
    expect(noticesOf(MENTOR_TG)[0]?.text).toContain('твой студент');
    expect(labelsOfLine(noticesOf(MENTOR_TG)[0] ?? { keyboard: [] })).toEqual([
      REVIEWS_LINK,
    ]);

    await write('Правка: ещё и разбирал ошибки подробно.');
    await Bun.sleep(QUIET_MS);

    expect(noticesOf(MENTOR_TG)).toHaveLength(1);
  });

  test('ментор написал студенту — «автор Алексей, твой ментор»', async () => {
    const campaignId = await openWindow();

    await writeReview(world.app, {
      authorTg: MENTOR_TG,
      campaignId,
      recipientId: SUBJECT_USER_ID,
      text: 'Марина стабильно выполняла задания и задавала точные вопросы.',
    });
    await waitUntil(() => noticesOf(SUBJECT_TG).length > 0);

    expect(noticesOf(SUBJECT_TG)).toHaveLength(1);
    expect(noticesOf(SUBJECT_TG)[0]?.text).toContain('Алексей');
    expect(noticesOf(SUBJECT_TG)[0]?.text).toContain('твой ментор');
  });

  test('студент написал студенту — «автор Марина, твой соученик»', async () => {
    const campaignId = await openWindow();

    await writeReview(world.app, {
      authorTg: SUBJECT_TG,
      campaignId,
      recipientId: ANDREY_USER_ID,
      text: 'Андрей был надёжным напарником по учебному проекту.',
    });
    await waitUntil(() => noticesOf(ANDREY_TG).length > 0);

    expect(noticesOf(ANDREY_TG)).toHaveLength(1);
    expect(noticesOf(ANDREY_TG)[0]?.text).toContain('Марина');
    expect(noticesOf(ANDREY_TG)[0]?.text).toContain('твой соученик');
  });

  test('нажатие ссылки — отзывы потока: текст отзыва и подпись автора', async () => {
    const campaignId = await openWindow();
    await writeReview(world.app, {
      authorTg: SUBJECT_TG,
      campaignId,
      recipientId: MENTOR_USER_ID,
      text: REVIEW_TEXT,
    });
    const mentor = world.person(MENTOR_TG);
    await waitUntil(() => noticesOf(MENTOR_TG).length > 0);

    await mentor.press(REVIEWS_LINK);

    expect(mentor.place().text).toContain('💬 Отзывы');
    expect(mentor.place().text).toContain(STREAM_TITLE);
    expect(mentor.place().text).toContain(REVIEW_TEXT);
    expect(mentor.place().text).toContain('Марина');
    expect(mentor.place().text).toContain('Алексей');
    expect(mentor.labels()).toContain('⬅️ К потоку');
  });

  test('автор без профиля — строка уходит без имени', async () => {
    publish(world.app, ReviewEvents.created, {
      reviewId: crypto.randomUUID(),
      campaignId: crypto.randomUUID(),
      scopeId: STREAM_ID,
      authorId: LOST_USER_ID,
      recipientId: SUBJECT_USER_ID,
      direction: 'mentor_student',
    });
    await waitUntil(() => noticesOf(SUBJECT_TG).length > 0);
    await Bun.sleep(QUIET_MS);

    expect(noticesOf(SUBJECT_TG)).toHaveLength(1);
    expect(noticesOf(SUBJECT_TG)[0]?.text).toContain('его написал твой ментор');
    expect(noticesOf(SUBJECT_TG)[0]?.text).not.toContain('автор');
  });
});

describe('уведомления при двух механизмах (BridgeWorld)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-notify-bridge');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('событие судьбы — в чате субъекта и ментора ровно одно сообщение, кнопка — ссылка беседы', async () => {
    const subject = world.person(SUBJECT_TG);
    const mentor = world.person(MENTOR_TG);

    await completeMarina(world.app);
    await waitUntil(
      () => subject.lines().length > 0 && mentor.lines().length > 0,
    );
    await Bun.sleep(QUIET_MS);

    // Судьба шлёт и чужие строки (`streams`: «🎓 Итог по модулю» студенту), считаем только приглашения.
    for (const person of [subject, mentor]) {
      const invites = person
        .lines()
        .filter((line) => line.text.includes(INVITE_TITLE));
      expect(invites).toHaveLength(1);
      const buttons = invites[0]?.keyboard.flat() ?? [];
      expect(buttons.map((button) => button.text)).toEqual([INVITE_LINK]);
      // Код прежнего механизма — `peer-review:campaign:list:<id>`; ссылка беседы без «:».
      for (const button of buttons) {
        expect('callback_data' in button).toBe(true);
        if ('callback_data' in button) {
          expect(button.callback_data).not.toContain(':');
        }
      }
    }
  });

  test('createReview — адресату ровно одно уведомление «новый отзыв», кнопка — ссылка беседы', async () => {
    await completeMarina(world.app);
    const campaign = await campaignOf(world.app, SUBJECT_USER_ID);
    const mentor = world.person(MENTOR_TG);

    await writeReview(world.app, {
      authorTg: SUBJECT_TG,
      campaignId: campaign.uuid,
      recipientId: MENTOR_USER_ID,
      text: REVIEW_TEXT,
    });
    await waitUntil(() =>
      mentor.lines().some((line) => line.text.includes(NEW_REVIEW)),
    );
    await Bun.sleep(QUIET_MS);

    const notices = mentor
      .lines()
      .filter((line) => line.text.includes(NEW_REVIEW));
    expect(notices).toHaveLength(1);
    const buttons = notices[0]?.keyboard.flat() ?? [];
    expect(buttons.map((button) => button.text)).toEqual([REVIEWS_LINK]);
    for (const button of buttons) {
      expect('callback_data' in button).toBe(true);
      if ('callback_data' in button) {
        expect(button.callback_data).not.toContain(':');
      }
    }
  });

  test('нажатие ссылки приглашения открывает кампанию беседы', async () => {
    const subject = world.person(SUBJECT_TG);
    await completeMarina(world.app);
    await waitUntil(() => outcomeArrived(subject));
    await Bun.sleep(QUIET_MS);

    await subject.press(INVITE_LINK);

    const campaign = lineWith(subject, 'О ком расскажешь?');
    expect(campaign.text).toContain(STREAM_TITLE);
    expect(campaign.text).toContain('О ком расскажешь?');
    expect(labelsOfLine(campaign)).toContain('Ментор — Алексей');
    // Беседа не шлёт кнопок со старыми кодами `peer-review:...`.
    for (const button of campaign.keyboard.flat()) {
      if ('callback_data' in button) {
        expect(button.callback_data).not.toStartWith('peer-review:');
      }
    }
  });
});
