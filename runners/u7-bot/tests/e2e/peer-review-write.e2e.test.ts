import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type BotPerson, BotWorld } from '../helpers/bot-world';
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

// Отзывы в беседе: хаб «Написать отзывы» открывают двери на хабах «Моя
// учёба» и «Мои потоки» (`open-school-bot-reviews.test.ts`), кнопка карточки
// потока ведёт в отзывы потока, текст на экране ввода идёт беседе, `/start`,
// `/cancel` и `/link` — тоже. Экраны и тексты беседы проверены в
// `frontend/peer-review`; здесь — сквозные сценарии.

const GUEST_TG = 1001; // «Гость» — читатель карточки потока
const CANDIDATE_TG = 1002; // «Кандидат» — чужой человек
const MENTOR_TG = 1004; // «Алексей» — ментор потока
const MENTOR_USER_ID = '44444444-4444-4444-4444-444444444444';
const MARINA_TG = 1007; // «Марина» — субъект новой кампании
const MARINA_USER_ID = '77777777-7777-4777-8777-777777777777';

const STREAM_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STREAM_TITLE = 'JS Core — Поток 2';
const STUDENT_ID = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1'; // запись Марины в потоке
/** Отзыв фикстур по потоку: автор Андрей, адресат ментор. */
const FIXTURE_REVIEW = 'Ментор давал понятную обратную связь по коду';

const INVITE_TITLE = 'Отзывы по потоку';
const MENU_BUTTON = '💬 Отзывы';
const WRITE_REVIEWS = '✍️ Написать отзывы';
const STUDY = '🎓 Моя учёба';
const MENTORING = '🛠️ Менторинг';
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const HUB_TITLE = '💬 Мои отзывы';
const HUB_CARD = `1. Поток «${STREAM_TITLE}»`;
const TO_MENTOR = 'Ментор — Алексей';
const BACK = 'Назад';
const REVIEW_TEXT = 'Ментор объяснял терпеливо и по делу.';
const SHORT_TEXT = 'abc12';
const NOT_FOUND = '⚠️ Кампания не найдена';
const SENT = '✅ Отзыв отправлен';
const CANCEL_CONFIRM = 'Введённое пропадёт. Отменить ввод?';
const LINK_PREFIX = 'start=';
/** Ожидание «ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Сообщение чата по `message_id` — как его видит человек сейчас. */
const lineOf = (person: BotPerson, messageId: number) =>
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
async function completeMarina(world: BotWorld): Promise<void> {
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

/** Хаб «Мои отзывы» по двери хаба: меню → `door` («Моя учёба» или «Менторинг») → «Написать отзывы». */
async function openHub(person: BotPerson, door: string): Promise<void> {
  await person.say('/start');
  await person.press(door);
  await person.press(WRITE_REVIEWS);
}

/** Хаб (уже открыт) → кампания Марины → «Ментор — Алексей»: экран ввода отзыва. */
async function openInput(person: BotPerson): Promise<void> {
  await person.press(HUB_CARD);
  await person.press(TO_MENTOR);
}

/** Карточка потока «JS Core — Поток 2» из каталога: школа → потоки → строка потока. */
async function openStreamCard(person: BotPerson): Promise<void> {
  await person.say('/start');
  await person.press('🏫 Школа');
  await person.press('📚 Потоки');
  await person.press(`🔵 ${STREAM_TITLE}`);
}

describe('отзывы потока из карточки потока', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('pr-write-scope');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('12. /link на отзывах потока — ссылка; у другого человека — те же отзывы: они публичны', async () => {
    const guest = world.person(GUEST_TG);
    await openStreamCard(guest);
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
  let world: BotWorld;
  let marina: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('pr-write-hub');
    await completeMarina(world);
    marina = world.person(MARINA_TG);
    await openHub(marina, STUDY);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('5. хаб → кампания → адресат → ввод; «Назад» — кампания; текст — «✅ Отзыв отправлен», ✅ у адресата, «Назад» — хаб с метриками; один отзыв нужному адресату', async () => {
    await marina.press(HUB_CARD);
    await marina.press(TO_MENTOR);
    expect(marina.last().text).toContain('✍️ Отзыв');

    await marina.press(BACK);

    expect(marina.last().text).toContain('О ком расскажешь?');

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

    await marina.say(REVIEW_TEXT);

    const written = await reviewsBy(world.app, MARINA_USER_ID);
    expect(written.map((row) => row.text)).toEqual([REVIEW_TEXT]);
  });

  test('8. на экране ввода /start — меню беседы; текст после этого — «Выбери вариант.», в отзыв не попадает', async () => {
    await openInput(marina);

    await marina.say('/start');

    expect(marina.last().text).toContain('Привет, Марина');
    expect(marina.last().text).toContain(
      'Здесь — школа, курсы и учёба. Выбери раздел.',
    );

    await marina.say(REVIEW_TEXT);

    expect(marina.last().text).toBe('Выбери вариант.');
    expect(await reviewsBy(world.app, MARINA_USER_ID)).toEqual([]);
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

  test('14. журнал без данных: ни текстов отзывов (принятого и отвергнутого), ни имени адресата, ни telegramId', async () => {
    await openInput(marina);
    await marina.say(SHORT_TEXT);
    await marina.say(REVIEW_TEXT);

    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(REVIEW_TEXT);
    expect(dump).not.toContain(SHORT_TEXT);
    expect(dump).not.toContain('Алексей');
    expect(dump).not.toMatch(new RegExp(`"telegramId":\\s*${MARINA_TG}\\b`));
  });
});

describe('хаб на две страницы', () => {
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
    name: 'core-education-pager',
    description:
      'Мир с шестью студентами одного потока: хаб ментора на две страницы',
    persons: [...(CORE_EDUCATION_WORLD.persons ?? []), ...PERSONS],
    students: [...(CORE_EDUCATION_WORLD.students ?? []), ...STUDENTS],
  };
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('pr-write-pager', { world: PAGER_WORLD });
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
    await openHub(mentor, MENTORING);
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

describe('хаб отзывов: выход в меню', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('pr-write-exit');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('3. «↩️ Главное меню» хаба — меню беседы', async () => {
    await completeMarina(world);
    const marina = world.person(MARINA_TG);
    await openHub(marina, STUDY);
    expect(marina.last().text).toContain(HUB_TITLE);

    await marina.press('↩️ Главное меню');

    expect(marina.last().text).toContain(MENU_HINT);
  });
});
