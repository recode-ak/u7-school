import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import { type BotPerson, BotWorld, buttonData } from '../helpers/bot-world';
import { waitUntil } from '../helpers/wait-until';

// Профиль на боевой сборке: «👤 Профиль» главного меню → своя карточка →
// «✏️ Имя» (непригодное имя не принимается, пригодное сохраняется и открывает
// карточку с новым именем) → «⚙️ Настройки» → «🕐 Часовой пояс» → выбор города →
// экран с новой зоной (город, код и смещение). Только проводка: правило имени, строки карточки и
// форма пояса проверены в `frontend/profile`. Человек —
// новый: Telegram прислал имя, которое правило не принимает, поэтому у него
// временное «Без имени». Окна и «Отзывы»: у студента с записью и одним
// полученным отзывом карточка ведёт в «🎓 Студенчество» и «📥 Отзывы мне», «Назад»
// возвращает в карточку; что показывают окна — тесты `frontend/profile`.
// Чужая карточка: студент с карточки своего потока («👤 Ментор») открывает
// профиль ментора и его окно «🧭 Менторство», листает до своего потока; вход из заявки в поток — отдельная
// проверка.

const NEWBIE_TG = 424_243;
const TEMPORARY_LABEL = `👤 ${USER_NAME_DEFAULT}`;

const PROFILE = '👤 Профиль';
const RENAME = '✏️ Имя';
const SETTINGS = '⚙️ Настройки';
const ZONE = '🕐 Часовой пояс';
const NAME_HINT = 'Напиши своё настоящее имя';
const RENAMED = '✅ Имя сохранено';
const NEW_NAME = 'Марина Иванова';

/** «Марина»: учится в «JS Core — Поток 2», один отзыв — от Андрея. */
const MARINA_TG = 1007;
const STUDY = '🎓 Студенчество';
const MY_REVIEWS = '📥 Отзывы мне';
const BACK = 'Назад';
const STUDY_STREAM = 'JS Core — Поток 2';
const MENTORING = '🧭 Менторство';
const NEXT = 'След. ▶️';
const OTHERS_REVIEWS = '📥 Отзывы';
const GUEST_NAME = 'Гость';
const REVIEW_TEXT = 'Работать в паре было легко';

/** `/start` человека, которого нет в мире: имя из Telegram — «.». */
const rawStart = {
  update_id: 9101,
  message: {
    message_id: 1,
    date: 1_700_000_000,
    chat: { id: NEWBIE_TG, type: 'private' },
    from: { id: NEWBIE_TG, is_bot: false, first_name: '.' },
    text: '/start',
    entities: [{ type: 'bot_command', offset: 0, length: 6 }],
  },
};

/** Подписи кнопок последнего сообщения человека. */
const labelsOfLast = (person: BotPerson) =>
  person
    .last()
    .keyboard.flat()
    .map((button) => button.text);

/** Тексты последних `count` сообщений: выход экрана и карточка могут прийти двумя сообщениями. */
const recent = (person: BotPerson, count = 2) =>
  person
    .lines()
    .slice(-count)
    .map((line) => line.text)
    .join('\n');

describe('E2E: профиль — имя и часовой пояс', () => {
  let world: BotWorld;
  let newbie: BotPerson;

  const view = async () =>
    (await world.app.userByTelegramId(NEWBIE_TG)).user.view();

  beforeEach(async () => {
    world = await BotWorld.create('profile-e2e');
    await world.receive(rawStart);
    newbie = world.person(NEWBIE_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('меню → «👤 Профиль» → «✏️ Имя»: непригодное имя не принимается, пригодное — «Имя сохранено» и карточка с новым именем', async () => {
    expect((await view()).name).toBe(USER_NAME_DEFAULT);

    await newbie.press(PROFILE);

    expect(newbie.last().text).toContain(TEMPORARY_LABEL);
    expect(labelsOfLast(newbie)).toEqual(
      expect.arrayContaining([RENAME, SETTINGS]),
    );

    await newbie.press(RENAME);
    await newbie.say('.');

    expect(newbie.last().text).toContain(NAME_HINT);
    expect((await view()).name).toBe(USER_NAME_DEFAULT);

    await newbie.say(NEW_NAME);

    expect(recent(newbie)).toContain(RENAMED);
    expect(newbie.last().text).toContain(`👤 ${NEW_NAME}`);
    expect(await view()).toMatchObject({
      name: NEW_NAME,
      nameSource: 'given',
    });
  });

  test('«👤 Профиль» → «⚙️ Настройки» → «🕐 Часовой пояс» → «Берлин»: экран показывает новую зону, запись сохранена', async () => {
    await newbie.press(PROFILE);
    await newbie.press(SETTINGS);

    expect(newbie.last().text).toContain(`${ZONE}: не задан`);

    await newbie.press(ZONE);
    // Подпись города несёт смещение сейчас: летом и зимой оно разное.
    const berlin = labelsOfLast(newbie).find((label) =>
      label.startsWith('Берлин ('),
    );
    if (berlin === undefined) throw new Error('нет кнопки «Берлин (UTC…)»');
    await newbie.press(berlin);

    expect(newbie.last().text).toContain(
      `${ZONE}: Берлин (Europe/Berlin, UTC+`,
    );
    expect((await view()).timeZone).toBe('Europe/Berlin');
  });
});

describe('E2E: профиль — окна и «Отзывы»', () => {
  let world: BotWorld;
  let marina: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('profile-windows-e2e');
    marina = world.person(MARINA_TG);
    await marina.say('/start');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('карточка → «🎓 Студенчество» → «Назад» → «📥 Отзывы мне» → «Назад»: окно и отзыв открываются, карточка возвращается', async () => {
    await marina.press(PROFILE);

    expect(labelsOfLast(marina)).toEqual(
      expect.arrayContaining([STUDY, MY_REVIEWS]),
    );

    await marina.press(STUDY);

    expect(marina.last().text).toContain(STUDY);
    expect(marina.last().text).toContain(STUDY_STREAM);

    await marina.press(BACK);

    expect(marina.last().text).toContain('👤 Марина');

    await marina.press(MY_REVIEWS);

    expect(marina.last().text).toContain(REVIEW_TEXT);

    await marina.press(BACK);

    expect(marina.last().text).toContain('👤 Марина');
  });
});

describe('E2E: профиль — чужая карточка (мир с ментором Алексеем)', () => {
  const STREAM_ROW = `🔵 ${STUDY_STREAM}`;
  const MENTOR_ENTRY = '👤 Ментор';

  let world: BotWorld;
  let marina: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('profile-other-e2e');
    marina = world.person(MARINA_TG);
    await marina.say('/start');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('карточка потока → «👤 Ментор» → «🧭 Менторство» → «Назад»: окно ментора открывается с потоком, карточка возвращается', async () => {
    await marina.press('🏫 Школа');
    await marina.press('📚 Потоки');
    await marina.press(STREAM_ROW);
    await marina.press(MENTOR_ENTRY);

    expect(marina.last().text).toContain('👤 Алексей');
    expect(labelsOfLast(marina)).toContain(MENTORING);

    await marina.press(MENTORING);

    expect(marina.last().text).toContain(MENTORING);
    // Карточки потоков — свежие по старту сверху: листаем до потока Марины.
    for (let page = 0; !marina.last().text.includes(STUDY_STREAM); page++) {
      if (page > 10) throw new Error(`нет карточки «${STUDY_STREAM}»`);
      await marina.press(NEXT);
    }

    await marina.press(BACK);

    expect(marina.last().text).toContain('👤 Алексей');
    expect(labelsOfLast(marina)).toContain(MENTORING);
  });
});

describe('E2E: профиль — вход из заявки в поток', () => {
  const GUEST_TG = 1001; // «Гость»: отзывов о нём нет
  const MENTOR_TG = 1004;
  const STREAM_ROW = '🔵 JS Core — Поток 2';
  const ENROLL = '📝 Записаться';
  const APPROVE = '✅ Принять';
  const NO_REVIEWS = 'Отзывов об этом человеке пока нет';

  let world: BotWorld;
  let guest: BotPerson;
  let mentor: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('profile-request-e2e');
    guest = world.person(GUEST_TG);
    mentor = world.person(MENTOR_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('заявка гостя → экран заявки → «👤 Профиль» → «📥 Отзывы» → «Назад» ×2: профиль подавшего, пустые «Отзывы», возврат на заявку', async () => {
    await guest.say('/start');
    await guest.press('🏫 Школа');
    await guest.press('📚 Потоки');
    await guest.press(STREAM_ROW);
    await guest.press(ENROLL);
    await guest.press(ENROLL);
    await waitUntil(() =>
      mentor.lines().some((line) => line.text.includes('Заявка в поток')),
    );
    const notice = mentor
      .lines()
      .findLast((line) => line.text.includes('Заявка в поток'));
    const toRequest = notice?.keyboard
      .flat()
      .find((b) => b.text !== APPROVE && 'callback_data' in b);
    if (notice === undefined || toRequest === undefined) {
      throw new Error('нет уведомления о заявке или ссылки на экран заявки');
    }
    await mentor.tap(buttonData(notice, toRequest.text), notice.message_id);

    expect(labelsOfLast(mentor)).toContain(PROFILE);

    await mentor.press(PROFILE);

    expect(mentor.last().text).toContain(`👤 ${GUEST_NAME}`);
    expect(labelsOfLast(mentor)).toContain(OTHERS_REVIEWS);

    await mentor.press(OTHERS_REVIEWS);

    expect(mentor.last().text).toContain(NO_REVIEWS);

    await mentor.press(BACK);

    expect(mentor.last().text).toContain(`👤 ${GUEST_NAME}`);

    await mentor.press(BACK);

    expect(mentor.last().text).toContain('Заявка в поток');
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([APPROVE, PROFILE]),
    );
  });
});
