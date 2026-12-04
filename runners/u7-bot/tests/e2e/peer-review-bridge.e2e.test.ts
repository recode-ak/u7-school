import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { BRIDGE_PATHS } from '../../src/bridge/bridge.const';
import { JsonBotSessionRepo } from '../../src/infra/json-bot-session-repo';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import { completeStudent, makeStudentActive } from '../helpers/student-fate';
import type { TestApp } from '../helpers/test-app';
import { waitUntil } from '../helpers/wait-until';
import {
  CORE_EDUCATION_WORLD,
  deterministicUuid,
  type PersonDef,
  type StudentDef,
  type WorldDefinition,
} from '../worlds';

// «Отзывы» на мосте перехода (Ф5 трека peer-review-dmg-ui): кнопка меню
// «💬 Отзывы» видна только при живых кампаниях и ведёт в хаб беседы, кнопка
// карточки потока — в отзывы потока и обратно в карточку беседы, прошлые
// кнопки — по адресу, текст на экране ввода идёт беседе даже при вводе старой
// сессии, `/cancel` и `/link` на экране беседы — беседе. Экраны и тексты
// беседы проверены в `frontend/peer-review`; здесь — переходы между
// механизмами.

const GUEST_TG = 1001; // «Гость» — читатель карточки потока
const CANDIDATE_TG = 1002; // «Кандидат» — чужой человек
const ANDREY_TG = 1003; // «Андрей» — субъект истёкшей кампании фикстур
const ANDREY_USER_ID = '33333333-3333-3333-3333-333333333333';
const MENTOR_TG = 1004; // «Алексей» — ментор потока
const MENTOR_USER_ID = '44444444-4444-4444-4444-444444444444';
const MARINA_TG = 1007; // «Марина» — субъект новой кампании
const MARINA_USER_ID = '77777777-7777-4777-8777-777777777777';
const BOT_ADMIN_TG = 8781337572; // адресат фикстурного отзыва, живых кампаний нет

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const STUDENT_ID = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1'; // запись Марины в потоке
const EXPIRED_CAMPAIGN_ID = 'c4a44444-4444-4444-8444-444444444444';
/** Отзыв фикстур по потоку: автор Андрей, адресат ментор. */
const FIXTURE_REVIEW = 'Ментор давал понятную обратную связь по коду';

const ANCHOR = 'peer-review/bridge';
const STREAM_ANCHOR = 'stream/bridge';
const INVITE_LINK = 'Окно отзывов';
const INVITE_TITLE = 'Отзывы по потоку';
const MENU_BUTTON = '💬 Отзывы';
const HUB_TITLE = '💬 Мои отзывы';
const HUB_CARD = `1. Поток «${STREAM_TITLE}»`;
const TO_MENTOR = 'Ментор — Алексей';
const BACK = 'Назад';
const REVIEW_TEXT = 'Ментор объяснял терпеливо и по делу.';
const SHORT_TEXT = 'abc12';
const BUTTONS_ONLY =
  'Сейчас я работаю с кнопками — сообщения не принимаются. Наберите /help — справка.';
const NOT_FOUND = '⚠️ Кампания не найдена';
const NO_WINDOWS = '⌛ Открытых окон отзывов нет';
const SENT = '✅ Отзыв отправлен';
const CANCEL_CONFIRM = 'Введённое пропадёт. Отменить ввод?';
const LINK_PREFIX = 'start=';
/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

type Seed = { readonly world: BridgeWorld; readonly person: BridgePerson };

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BridgePerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Сообщение чата по `message_id` — как его видит человек сейчас. */
const lineOf = (person: BridgePerson, messageId: number) =>
  person.lines().find((line) => line.message_id === messageId);

/** Код ссылки из текста заметки `/link`: Telegram мог экранировать знаки. */
function linkCodeOf(text: string): string {
  const raw = text.split(LINK_PREFIX)[1] ?? '';
  return raw.replaceAll('\\', '').split(/\s/)[0] ?? '';
}

/** Записи отзывов хранилища, автор которых — `authorId`. */
async function reviewsBy(
  app: TestApp,
  authorId: string,
): Promise<Array<{ recipientId: string; text: string }>> {
  const rows = JSON.parse(
    await Bun.file(app.fixtures.peerReview.reviews).text(),
  ) as Array<{ authorId: string; recipientId: string; text: string }>;
  return rows.filter((row) => row.authorId === authorId);
}

/**
 * Марина завершила поток: ER открывает окно, приглашения уходят ей и ментору.
 * Запись Марины в мире уже `advanced` (её читает `equivalence.test.ts`), а
 * `completed` теперь публикуется только при первой постановке исхода —
 * перед итогом возвращаем запись в учёбу в копии стенда.
 */
async function completeMarina(world: BridgeWorld): Promise<void> {
  await makeStudentActive(world.app, STUDENT_ID);
  await completeStudent(world.app, {
    callerTelegramId: MENTOR_TG,
    streamId: STREAM_ID,
    studentId: STUDENT_ID,
    outcome: 'advanced',
  });
  await waitUntil(
    () =>
      world
        .person(MARINA_TG)
        .lines()
        .some((line) => line.text.includes(INVITE_TITLE)) &&
      world
        .person(MENTOR_TG)
        .lines()
        .some((line) => line.text.includes(INVITE_TITLE)),
  );
  await Bun.sleep(QUIET_MS);
}

/** Id живой кампании Марины в потоке. */
async function marinaCampaignId(app: TestApp): Promise<string> {
  const campaign = await app.reviewCampaignRepo.findBySubject(
    STREAM_ID,
    MARINA_USER_ID,
  );
  if (campaign === undefined) throw new Error('кампания не создана');
  return campaign.uuid;
}

/** `/start` и «💬 Отзывы» меню: хаб беседы новым сообщением. */
async function openHub(person: BridgePerson): Promise<void> {
  await person.say('/start');
  await person.press(MENU_BUTTON);
}

/** Хаб → кампания Марины → «Ментор — Алексей»: экран ввода отзыва. */
async function openInput(person: BridgePerson): Promise<void> {
  await openHub(person);
  await person.press(HUB_CARD);
  await person.press(TO_MENTOR);
}

/** Прошлая кнопка карточки потока, нажатая после перезапуска: карточка беседы, путь старой сессии — якорь `stream/bridge`. */
async function openStreamCard(world: BridgeWorld, tg: number): Promise<Seed> {
  const planted = await world.plantLegacyScreen(
    tg,
    { path: 'stream/catalog', seq: 4 },
    { text: 'Поток', code: `stream:view-stream:view:${STREAM_ID}` },
  );
  const restarted = await world.restart();
  const person = restarted.person(tg);
  await person.tap(planted.data, planted.line.message_id);
  return { world: restarted, person };
}

describe('кнопка меню «💬 Отзывы» — только при живых кампаниях (критерий 6)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-menu');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('1. до судьбы у Марины кнопки нет; у человека с отзывами о себе, но без живых кампаний, — тоже', async () => {
    for (const tg of [MARINA_TG, BOT_ADMIN_TG]) {
      const person = world.person(tg);

      await person.say('/start');

      expect(labelsOfLast(person)).not.toContain(MENU_BUTTON);
    }
  });

  test('2. после судьбы кнопка есть в порядке priority; нажатие — меню погашено маркером, хаб беседы новым сообщением, путь — якорь', async () => {
    const marina = world.person(MARINA_TG);
    await completeMarina(world);
    await marina.say('/start');
    const menu = marina.last();
    const labels = labelsOfLast(marina);
    expect(labels).toContain(MENU_BUTTON);
    expect(labels.indexOf('📖 Курсы')).toBeLessThan(
      labels.indexOf(MENU_BUTTON),
    );
    expect(labels.indexOf(MENU_BUTTON)).toBeLessThan(
      labels.indexOf('❓ Помощь'),
    );

    await marina.press(MENU_BUTTON);

    const [retired, hub] = marina.lines().slice(-2);
    expect(retired?.message_id).toBe(menu.message_id);
    expect(retired?.text.endsWith(`Вы выбрали: ${MENU_BUTTON}`)).toBe(true);
    expect(retired?.keyboard).toEqual([]);
    expect(hub?.message_id).toBeGreaterThan(menu.message_id);
    expect(hub?.text).toContain(HUB_TITLE);
    expect(world.dialogOf(MARINA_TG)?.path).toBe(ANCHOR);
  });

  test('3. «↩️ Главное меню» хаба — главное меню старого механизма', async () => {
    const marina = world.person(MARINA_TG);
    await completeMarina(world);
    await openHub(marina);

    await marina.press('↩️ Главное меню');

    expect(marina.last().text).toContain('Главное меню');
    expect(world.dialogOf(MARINA_TG)?.path).toBe('app/menu');
  });
});

describe('отзывы потока из карточки потока (критерий 5)', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-scope');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('4. «💬 Отзывы» карточки — отзывы потока беседы, «⬅️ К потоку» — карточка потока беседы', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await openStreamCard(world, GUEST_TG));
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(STREAM_ANCHOR);

    await guest.press(MENU_BUTTON);

    expect(guest.last().text).toContain('💬 Отзывы');
    expect(guest.last().text).toContain(STREAM_TITLE);
    expect(guest.last().text).toContain(FIXTURE_REVIEW);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(STREAM_ANCHOR);

    await guest.press('⬅️ К потоку');

    expect(guest.last().text).toContain(STREAM_TITLE);
  });

  test('12. /link на отзывах потока — ссылка; у другого человека — те же отзывы: они публичны', async () => {
    let guest: BridgePerson;
    ({ world, person: guest } = await openStreamCard(world, GUEST_TG));
    expect(world.dialogOf(GUEST_TG)?.path).toBe(STREAM_ANCHOR);
    await guest.press(MENU_BUTTON);

    await guest.say('/link');
    const code = linkCodeOf(guest.last().text);
    expect(code).toHaveLength(22);
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say(`/start ${code}`);

    expect(candidate.last().text).toContain('💬 Отзывы');
    expect(candidate.last().text).toContain(STREAM_TITLE);
    expect(candidate.last().text).toContain(FIXTURE_REVIEW);
  });
});

describe('написать отзыв из хаба', () => {
  let world: BridgeWorld;
  let marina: BridgePerson;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-write');
    marina = world.person(MARINA_TG);
    await completeMarina(world);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('5. хаб → кампания → адресат → ввод; «Назад» — кампания; текст — «✅ Отзыв отправлен», ✅ у адресата, «Назад» — хаб с метриками; один отзыв нужному адресату', async () => {
    await openHub(marina);
    await marina.press(HUB_CARD);
    await marina.press(TO_MENTOR);
    expect(marina.last().text).toContain('✍️ Отзыв');

    await marina.press(BACK);

    expect(marina.last().text).toContain('О ком расскажешь?');
    expect(world.dialogOf(MARINA_TG)?.path).toBe(ANCHOR);

    await marina.press(TO_MENTOR);
    await marina.say(REVIEW_TEXT);

    expect(marina.last().text).toContain(SENT);
    expect(marina.last().text).toContain('О ком расскажешь?');
    expect(labelsOfLast(marina)).toContain(`✅ ${TO_MENTOR}`);

    await marina.press(BACK);

    expect(marina.last().text).toContain(HUB_TITLE);
    expect(marina.last().text).toMatch(/Метрики: 1\/3 \(\d+ дн\.\)/);
    const written = await reviewsBy(world.app, MARINA_USER_ID);
    expect(written).toHaveLength(1);
    expect(written[0]?.recipientId).toBe(MENTOR_USER_ID);
    expect(written[0]?.text).toBe(REVIEW_TEXT);
  });

  test('7. 5 знаков — заметка и вопрос с «След. ▶️» и «❌ Отмена»; /cancel при введённом — подтверждение, «Отменить» — «Ввод отменён.» и экран ввода с кнопками, главного меню нет, отзыва нет; затем текст — отзыв сохранён', async () => {
    await openInput(marina);

    await marina.say(SHORT_TEXT);

    expect(marina.last().text).toContain('от 10 символов');
    expect(labelsOfLast(marina)).toEqual(['🚫 След. ▶️', '❌ Отмена']);

    await marina.say('/cancel');

    expect(marina.last().text).toBe(CANCEL_CONFIRM);
    expect(labelsOfLast(marina)).toEqual(['Отменить', 'Продолжить ввод']);
    expect(await reviewsBy(world.app, MARINA_USER_ID)).toEqual([]);

    await marina.press('Отменить');

    expect(marina.last().text.startsWith('Ввод отменён.')).toBe(true);
    expect(marina.last().text).toContain('✍️ Отзыв');
    expect(labelsOfLast(marina)).toContain(BACK);
    expect(
      marina.lines().some((line) => line.text.includes('*Главное меню*')),
    ).toBe(false);
    expect(world.dialogOf(MARINA_TG)?.path).toBe(ANCHOR);
    expect(await reviewsBy(world.app, MARINA_USER_ID)).toEqual([]);

    await marina.say(REVIEW_TEXT);

    const written = await reviewsBy(world.app, MARINA_USER_ID);
    expect(written.map((row) => row.text)).toEqual([REVIEW_TEXT]);
  });

  test('7а. кнопка «❌ Отмена» при введённом — то же подтверждение; «Продолжить ввод» возвращает вопрос с кнопками, текст после этого сохраняет отзыв', async () => {
    await openInput(marina);
    await marina.say(SHORT_TEXT);

    await marina.press('❌ Отмена');

    expect(marina.last().text).toBe(CANCEL_CONFIRM);
    expect(labelsOfLast(marina)).toEqual(['Отменить', 'Продолжить ввод']);
    expect(await reviewsBy(world.app, MARINA_USER_ID)).toEqual([]);

    await marina.press('Продолжить ввод');

    expect(marina.last().text).toContain('от 10 символов');
    expect(labelsOfLast(marina)).toEqual(['🚫 След. ▶️', '❌ Отмена']);
    expect(world.dialogOf(MARINA_TG)?.path).toBe(ANCHOR);

    await marina.say(REVIEW_TEXT);

    const written = await reviewsBy(world.app, MARINA_USER_ID);
    expect(written.map((row) => row.text)).toEqual([REVIEW_TEXT]);
  });

  test('8. критерий 7: на экране ввода /start — приветствие старого; текст после этого — «работаю с кнопками», в отзыв не попадает, экран ввода не изменён', async () => {
    await openInput(marina);
    const input = marina.last();
    const snapshot = lineOf(marina, input.message_id);

    await marina.say('/start');

    expect(marina.last().text).toContain('Привет, Марина');
    expect(world.dialogOf(MARINA_TG)?.path).toBe('app/menu');

    await marina.say(REVIEW_TEXT);

    await world.api.reached((journal) =>
      journal.some(
        (call) =>
          call.method === 'sendMessage' && call.params.text === BUTTONS_ONLY,
      ),
    );
    expect(await reviewsBy(world.app, MARINA_USER_ID)).toEqual([]);
    expect(lineOf(marina, input.message_id)).toEqual(snapshot);
  });

  test('11. /link на экране ввода — ссылка; у другого человека /start <код> — «Кампания не найдена» без имён и названия потока', async () => {
    await openInput(marina);

    await marina.say('/link');
    const code = linkCodeOf(marina.last().text);
    expect(code).toHaveLength(22);
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say(`/start ${code}`);

    expect(candidate.last().text).toContain(NOT_FOUND);
    expect(candidate.last().text).not.toContain('Алексей');
    expect(candidate.last().text).not.toContain('Марина');
    expect(candidate.last().text).not.toContain('JS Core');
    expect(candidate.last().text).not.toContain('Метрики');
    expect(candidate.last().text).not.toContain('/3');
  });

  test('11. /link на экране кампании — ссылка; у другого человека — «Кампания не найдена» без прогресса, имён и названия потока', async () => {
    await openHub(marina);
    await marina.press(HUB_CARD);

    await marina.say('/link');
    const code = linkCodeOf(marina.last().text);
    const candidate = world.person(CANDIDATE_TG);
    await candidate.say(`/start ${code}`);

    expect(candidate.last().text).toContain(NOT_FOUND);
    for (const leaked of ['Алексей', 'Марина', 'JS Core', 'Метрики', '/3']) {
      expect(candidate.last().text).not.toContain(leaked);
    }
  });

  test('14. журнал без данных: ни текстов отзывов (принятого и отвергнутого), ни имени адресата, ни telegramId, ни кодов прежних кнопок', async () => {
    await openInput(marina);
    await marina.say(SHORT_TEXT);
    await marina.say(REVIEW_TEXT);

    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(REVIEW_TEXT);
    expect(dump).not.toContain(SHORT_TEXT);
    expect(dump).not.toContain('Алексей');
    expect(dump).not.toMatch(new RegExp(`"telegramId":\\s*${MARINA_TG}\\b`));
    expect(dump).not.toContain('peer-review:');
  });
});

describe('«не тому адресату»: ссылка, затем текст при вводе старой сессии', () => {
  let world: BridgeWorld;

  afterEach(async () => {
    await world.cleanup();
  });

  /** Ввод старого механизма, повисший на сессии Марины до перезапуска. */
  const OLD_INPUTS = [
    {
      scenario: '9',
      title: 'ввод старой кампании',
      path: 'peer-review/campaign',
      context: (campaignId: string) => ({
        campaignId,
        recipientId: ANDREY_USER_ID,
      }),
    },
  ] as const;

  for (const old of OLD_INPUTS) {
    test(`${old.scenario}. ${old.title}: ссылка «Окно отзывов» → кампания → адресат → текст — отзыв Алексею, а не старому вводу; ввод снят`, async () => {
      world = await BridgeWorld.create(`pr-bridge-hold-${old.scenario}`);
      await completeMarina(world);
      const campaignId = await marinaCampaignId(world.app);
      await world.saveSession(MARINA_TG, {
        dialog: {
          path: old.path,
          seq: 4,
          input: { context: old.context(campaignId) },
        },
      });
      world = await world.restart();
      const marina = world.person(MARINA_TG);

      await marina.press(INVITE_LINK);
      await marina.press(TO_MENTOR);
      await marina.say(REVIEW_TEXT);

      const written = await reviewsBy(world.app, MARINA_USER_ID);
      expect(written.map((row) => row.recipientId)).toEqual([MENTOR_USER_ID]);
      const dialog = world.dialogOf(MARINA_TG);
      expect(BRIDGE_PATHS).toContain(dialog?.path ?? '');
      expect(dialog?.input).toBeUndefined();
    });
  }
});

describe('хаб на две страницы (ФР-2)', () => {
  const PAGER_TEXT = 'Студент работал стабильно и задавал точные вопросы.';
  const PAGE_STUDENTS = 6; // PAGE_SIZE хаба — 5
  const PERSONS: PersonDef[] = Array.from(
    { length: PAGE_STUDENTS },
    (_, i) => ({
      key: `pager-${i}`,
      uuid: deterministicUuid(`person:pager-${i}`),
      name: `Ученик ${i + 1}`,
      telegramId: 2100 + i,
      roles: ['GUEST'],
      registeredAt: 'T-20d',
    }),
  );
  const STUDENT_IDS = Array.from({ length: PAGE_STUDENTS }, (_, i) =>
    deterministicUuid(`student:pager-${i}`),
  );
  const STUDENTS: StudentDef[] = STUDENT_IDS.map((uuid, i) => ({
    key: `student-pager-${i}`,
    uuid,
    personKey: `pager-${i}`,
    streamKey: 'stream-2-active',
    enrolledAt: 'T-15d',
    status: 'advanced',
    currentStepId: 'd3d3d3d3-d3d3-d3d3-d3d3-d3d3d3d3d3d3',
    steps: [],
  }));
  /** Мир `core-education` плюс шесть студентов потока: у ментора шесть живых кампаний после судьбы. */
  const PAGER_WORLD: WorldDefinition = {
    ...CORE_EDUCATION_WORLD,
    name: 'core-education-bridge-pager',
    description:
      'Мир с шестью студентами одного потока: хаб ментора на две страницы',
    persons: [...(CORE_EDUCATION_WORLD.persons ?? []), ...PERSONS],
    students: [...(CORE_EDUCATION_WORLD.students ?? []), ...STUDENTS],
  };
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-pager', { world: PAGER_WORLD });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('6. «След. ▶️» — стр. 2, карточка с одним адресатом — сразу ввод; после текста возврат на ту же стр. 2, ✅ у карточки, «Метрики: 1/1»', async () => {
    const mentor = world.person(MENTOR_TG);
    // В мире уже есть отзывы ментора — считаем только новый.
    const before = await reviewsBy(world.app, MENTOR_USER_ID);
    for (const studentId of STUDENT_IDS) {
      // Записи мира уже `advanced`, а `completed` публикуется только при первой
      // постановке исхода: возвращаем запись в учёбу в копии стенда.
      await makeStudentActive(world.app, studentId);
      await completeStudent(world.app, {
        callerTelegramId: MENTOR_TG,
        streamId: STREAM_ID,
        studentId,
        outcome: 'advanced',
      });
    }
    await waitUntil(
      () =>
        mentor.lines().filter((line) => line.text.includes(INVITE_TITLE))
          .length >= PAGE_STUDENTS,
    );
    await Bun.sleep(QUIET_MS);
    await openHub(mentor);
    expect(labelsOfLast(mentor)).toContain('След. ▶️');

    await mentor.press('След. ▶️');

    const card = labelsOfLast(mentor).find((label) => label.startsWith('6. '));
    expect(card).toBeDefined();
    expect(labelsOfLast(mentor)).toContain('◀️ Пред.');
    await mentor.press(card ?? '');
    expect(mentor.last().text).toContain('✍️ Отзыв');
    await mentor.say(PAGER_TEXT);

    expect(mentor.last().text).toContain(SENT);
    expect(mentor.last().text).toContain(HUB_TITLE);
    expect(mentor.last().text).toContain('Метрики: 1/1');
    expect(labelsOfLast(mentor)).toContain(`✅ ${card}`);
    expect(labelsOfLast(mentor)).toContain('◀️ Пред.');
    expect(labelsOfLast(mentor)).not.toContain('След. ▶️');
    const added = (await reviewsBy(world.app, MENTOR_USER_ID)).filter(
      (row) => !before.some((old) => old.text === row.text),
    );
    const studentNumber = Number(/Ученик (\d+)/.exec(card ?? '')?.[1]);
    expect(added).toHaveLength(1);
    expect(added[0]?.recipientId).toBe(PERSONS[studentNumber - 1]?.uuid ?? '');
    expect(added[0]?.text).toBe(PAGER_TEXT);
  });
});

describe('прошлые кнопки приглашений', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-legacy');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Прошлая кнопка отзывов в сообщении старого механизма, нажатая после перезапуска. */
  async function pressLegacy(tg: number, code: string): Promise<BridgePerson> {
    const planted = await world.plantLegacyScreen(
      tg,
      { path: 'peer-review/my-reviews', seq: 4 },
      { text: INVITE_LINK, code },
    );
    world = await world.restart();
    const person = world.person(tg);
    await person.tap(planted.data, planted.line.message_id);
    return person;
  }

  test('13. peer-review:campaign:list:<своя живая> — кампания беседы', async () => {
    await completeMarina(world);
    const campaignId = await marinaCampaignId(world.app);

    const marina = await pressLegacy(
      MARINA_TG,
      `peer-review:campaign:list:${campaignId}`,
    );

    expect(marina.last().text).toContain('О ком расскажешь?');
    expect(world.dialogOf(MARINA_TG)?.path).toBe(ANCHOR);
  });

  test('13. peer-review:campaign:list:<случайный uuid> — хаб', async () => {
    await completeMarina(world);

    const marina = await pressLegacy(
      MARINA_TG,
      `peer-review:campaign:list:${crypto.randomUUID()}`,
    );

    expect(marina.last().text).toContain(HUB_TITLE);
    expect(marina.last().text).not.toContain(NOT_FOUND);
  });

  test('13. peer-review:reviews-for-me:view — хаб', async () => {
    await completeMarina(world);

    const marina = await pressLegacy(
      MARINA_TG,
      'peer-review:reviews-for-me:view',
    );

    expect(marina.last().text).toContain(HUB_TITLE);
  });

  test('13. истёкшая кампания фикстур у Андрея — хаб «Открытых окон отзывов нет», а не «Кампания не найдена»', async () => {
    const andrey = await pressLegacy(
      ANDREY_TG,
      `peer-review:campaign:list:${EXPIRED_CAMPAIGN_ID}`,
    );

    expect(andrey.last().text).toContain(NO_WINDOWS);
    expect(andrey.last().text).not.toContain(NOT_FOUND);
    expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
  });
});

describe('сессия прошлой версии: ввод старой кампании (данные Ф6)', () => {
  // Так лежит на проде: экран и ввод старого механизма у человека, кампания
  // закрыта, сторис старого контроллера в сборке нет (контроллер `peer-review`
  // — мост), коды кнопок сжаты в short-id.
  const LEGACY_PATH = 'peer-review/campaign';
  const LEGACY_SEQ = 7;
  const LEGACY_BUTTON = 'Кампании отзывов';
  const SHORT_CAMPAIGN = `~${EXPIRED_CAMPAIGN_ID.slice(0, 8)}`;
  const MAIN_MENU = 'Главное меню';
  const OLD_CONTEXT = {
    campaignId: EXPIRED_CAMPAIGN_ID,
    recipientId: MENTOR_USER_ID,
  };
  let world: BridgeWorld;
  let andrey: BridgePerson;
  /** Данные кнопки и `message_id` сообщения прошлой жизни бота. */
  let pastButton: string;
  let pastMessage: number;

  beforeEach(async () => {
    world = await BridgeWorld.create('pr-bridge-legacy-data');
    await new JsonBotSessionRepo(
      `${world.dbDir}/bot/sessions.json`,
      `${world.dbDir}/bot/short-ids.json`,
    ).saveShortId(SHORT_CAMPAIGN, EXPIRED_CAMPAIGN_ID);
    const button = {
      text: LEGACY_BUTTON,
      code: `peer-review:campaign:list:${SHORT_CAMPAIGN}`,
    };
    const planted = await world.plantLegacyScreen(
      ANDREY_TG,
      { path: LEGACY_PATH, seq: LEGACY_SEQ },
      button,
    );
    await world.saveSession(ANDREY_TG, {
      dialog: {
        path: LEGACY_PATH,
        seq: LEGACY_SEQ,
        input: { context: OLD_CONTEXT },
      },
      screen: {
        messageId: planted.line.message_id,
        ownerSeq: LEGACY_SEQ,
        text: planted.line.text,
        keyboard: { rows: [[button]], isMultiple: false },
      },
    });
    world = await world.restart();
    andrey = world.person(ANDREY_TG);
    pastButton = planted.data;
    pastMessage = planted.line.message_id;
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('П-55. текст на экране ввода старой кампании — «работаю с кнопками», отзыва нет, бот жив', async () => {
    const before = await reviewsBy(world.app, ANDREY_USER_ID);
    expect(world.dialogOf(ANDREY_TG)?.input).toBeDefined();

    await andrey.say(REVIEW_TEXT);

    await waitUntil(() =>
      andrey.lines().some((line) => line.text === BUTTONS_ONLY),
    );
    expect(andrey.last().text).toBe(BUTTONS_ONLY);
    expect(await reviewsBy(world.app, ANDREY_USER_ID)).toEqual(before);

    await andrey.say('/start');

    expect(labelsOfLast(andrey)).toContain('🏫 Школа');
  });

  test('П-55. прошлая кнопка со short-id — хаб беседы «Открытых окон отзывов нет», а не «Кампания не найдена»', async () => {
    expect(pastButton).not.toContain(EXPIRED_CAMPAIGN_ID);

    await andrey.tap(pastButton, pastMessage);

    expect(andrey.last().text).toContain(NO_WINDOWS);
    expect(andrey.last().text).not.toContain(NOT_FOUND);
    expect(world.dialogOf(ANDREY_TG)?.path).toBe(ANCHOR);
  });

  test('П-55. /cancel — главное меню старого механизма, ввод старой кампании снят', async () => {
    await andrey.say('/cancel');

    expect(andrey.last().text).toContain(MAIN_MENU);
    expect(world.dialogOf(ANDREY_TG)?.path).toBe('app/menu');
    expect(world.dialogOf(ANDREY_TG)?.input).toBeUndefined();
  });
});
