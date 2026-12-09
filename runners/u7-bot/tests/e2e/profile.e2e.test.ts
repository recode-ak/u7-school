import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  MessagesModuleDef,
  SendMessageUcDef,
} from '@u7-scl/domain/messages/contract';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BotPerson, BotWorld, buttonData } from '../helpers/bot-world';
import { privateBotStatus } from '../helpers/private-bot-status';
import { waitUntil } from '../helpers/wait-until';

// Профиль на боевой сборке: «👤 Профиль» главного меню → своя карточка →
// «✏️ Имя» (непригодное имя не принимается, пригодное сохраняется и открывает
// карточку без пометки) → «⚙️ Настройки» → «🕐 Часовой пояс» → выбор города →
// экран с новой зоной. Только проводка: правило имени, строки карточки и
// форма пояса проверены в `frontend/profile` и `frontend/app`. Человек —
// новый: Telegram прислал имя, которое правило не принимает, поэтому у него
// временное «Без имени». Окна и «Отзывы»: у студента с записью и одним
// полученным отзывом карточка ведёт в «🎓 Учёба» и «📥 Отзывы мне», «Назад»
// возвращает в карточку; что показывают окна — тесты `frontend/profile`.
// Сообщения: человеку пришло сообщение, его уведомление несёт кнопки
// «Ответить» и «Профиль»; через «Профиль» открывается чужая карточка,
// «✉️ Написать» → текст → «Сообщение отправлено», у адресата — ровно одно
// уведомление с теми же кнопками. Ответ по кнопке, окно «Менторство» чужого,
// блокировка бота адресатом и вход из заявки в поток — отдельные проверки.

const NEWBIE_TG = 424_243;
const MARKED_LABEL = `👤 ${USER_NAME_DEFAULT} (имя ещё не указано)`;

const PROFILE = '👤 Профиль';
const RENAME = '✏️ Имя';
const SETTINGS = '⚙️ Настройки';
const ZONE = '🕐 Часовой пояс';
const NAME_HINT = 'Напиши своё настоящее имя';
const RENAMED = '✅ Имя сохранено';
const NEW_NAME = 'Марина Иванова';

/** «Марина»: учится в «JS Core — Поток 2», один отзыв — от Андрея. */
const MARINA_TG = 1007;
const STUDY = '🎓 Учёба';
const MY_REVIEWS = '📥 Отзывы мне';
const BACK = 'Назад';
const STUDY_STREAM = 'JS Core — Поток 2';
const MENTORING = '🧑‍🏫 Менторство';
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

  test('меню → «👤 Профиль» → «✏️ Имя»: непригодное имя не принимается, пригодное — «Имя сохранено» и карточка без пометки', async () => {
    expect((await view()).name).toBe(USER_NAME_DEFAULT);

    await newbie.press(PROFILE);

    expect(newbie.last().text).toContain(MARKED_LABEL);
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
    expect(newbie.last().text).not.toContain('имя ещё не указано');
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
    await newbie.press('Берлин');

    expect(newbie.last().text).toContain(`${ZONE}: Берлин`);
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

  test('карточка → «🎓 Учёба» → «Назад» → «📥 Отзывы мне» → «Назад»: окно и отзыв открываются, карточка возвращается', async () => {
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

describe('E2E: профиль — написать через бота', () => {
  const MENTOR_TG = 1004; // «Алексей»
  const MARINA_UUID = '77777777-7777-4777-8777-777777777777';
  const WRITE = '✉️ Написать';
  const REPLY = '↩️ Ответить';
  const MENTOR_UUID = '44444444-4444-4444-4444-444444444444';
  const SECOND_TEXT = 'Марина, напомню про срок.';
  const FIRST_TEXT = 'Марина, как продвигается проект?';
  const ANSWER_TEXT = 'Почти закончила, на неделе покажу.';
  const SENT = '✅ Сообщение отправлено';

  let world: BotWorld;
  let marina: BotPerson;
  let mentor: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('profile-message-e2e');
    marina = world.person(MARINA_TG);
    mentor = world.person(MENTOR_TG);
    await marina.say('/start');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('сообщение приходит с кнопками → «👤 Профиль» → «Написать» → текст: отправлено, у адресата одно уведомление с кнопками', async () => {
    const sender = await world.app.userByTelegramId(MENTOR_TG);
    expectOk(
      await world.app.apiApp.dispatch(
        MessagesModuleDef,
        SendMessageUcDef.command({ toUserId: MARINA_UUID, text: FIRST_TEXT }),
        sender,
        testTrace(),
      ),
    );
    await waitUntil(() => marina.last().text.includes(FIRST_TEXT));

    expect(labelsOfLast(marina)).toEqual(
      expect.arrayContaining([REPLY, PROFILE]),
    );

    await marina.press(PROFILE);

    expect(marina.last().text).toContain('👤 Алексей');
    expect(labelsOfLast(marina)).toContain(WRITE);

    await marina.press(WRITE);
    await marina.say(ANSWER_TEXT);

    expect(recent(marina)).toContain(SENT);
    await waitUntil(() =>
      mentor.lines().some((line) => line.text.includes(ANSWER_TEXT)),
    );
    const delivered = mentor
      .lines()
      .filter((line) => line.text.includes(ANSWER_TEXT));
    expect(delivered).toHaveLength(1);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([REPLY, PROFILE]),
    );
  });

  /** Записи сообщений мира по порядку создания. */
  const storedMessages = async () =>
    (await Bun.file(`${world.dbDir}/messages/messages.json`).json()) as {
      uuid: string;
      fromUserId: string;
      toUserId: string;
      text: string;
      replyTo?: string;
    }[];

  /** Ментор `MENTOR_TG` пишет Марине через UC; ждём уведомление. */
  const mentorWrites = async (text: string) => {
    const sender = await world.app.userByTelegramId(MENTOR_TG);
    expectOk(
      await world.app.apiApp.dispatch(
        MessagesModuleDef,
        SendMessageUcDef.command({ toUserId: MARINA_UUID, text }),
        sender,
        testTrace(),
      ),
    );
    await waitUntil(() => marina.last().text.includes(text));
  };

  test('«↩️ Ответить» → форма ответа → текст: «Сообщение отправлено», путь после — главное меню, отправителю одно уведомление с кнопками, ответ записан со ссылкой на исходное', async () => {
    await mentorWrites(FIRST_TEXT);

    await marina.press(REPLY);

    expect(marina.last().text).toContain('Алексей');
    await marina.say(ANSWER_TEXT);

    expect(recent(marina)).toContain(SENT);
    expect(labelsOfLast(marina)).toEqual(
      expect.arrayContaining(['🏫 Школа', PROFILE]),
    );
    await waitUntil(() =>
      mentor.lines().some((line) => line.text.includes(ANSWER_TEXT)),
    );
    const delivered = mentor
      .lines()
      .filter((line) => line.text.includes(ANSWER_TEXT));
    expect(delivered).toHaveLength(1);
    expect(labelsOfLast(mentor)).toEqual(
      expect.arrayContaining([REPLY, PROFILE]),
    );
    const stored = await storedMessages();
    expect(stored).toHaveLength(2);
    expect(stored[1]).toMatchObject({
      fromUserId: MARINA_UUID,
      toUserId: MENTOR_UUID,
      text: ANSWER_TEXT,
      replyTo: stored[0]?.uuid,
    });
  });

  test('чужой профиль → «🧑‍🏫 Менторство» → «Назад»: окно ментора открывается с потоком, карточка возвращается', async () => {
    await mentorWrites(FIRST_TEXT);
    await marina.press(PROFILE);

    expect(labelsOfLast(marina)).toContain(MENTORING);

    await marina.press(MENTORING);

    expect(marina.last().text).toContain(MENTORING);
    expect(marina.last().text).toContain(STUDY_STREAM);

    await marina.press(BACK);

    expect(marina.last().text).toContain('👤 Алексей');
    expect(labelsOfLast(marina)).toContain(MENTORING);
  });

  test('адресат остановил бота (kicked): в его профиле «Написать» отключена с причиной; запустил снова (member) — доступна', async () => {
    await mentorWrites(FIRST_TEXT);
    await world.receive(privateBotStatus(MENTOR_TG, 'kicked'));

    await marina.press(PROFILE);

    expect(marina.last().text).toContain('остановил(а) бота');
    expect(labelsOfLast(marina)).toContain(`🚫 ${WRITE}`);
    expect(labelsOfLast(marina)).not.toContain(WRITE);

    await world.receive(privateBotStatus(MENTOR_TG, 'member'));
    await mentorWrites(SECOND_TEXT);
    await marina.press(PROFILE);

    expect(marina.last().text).not.toContain('остановил(а) бота');
    expect(labelsOfLast(marina)).toContain(WRITE);
    expect(labelsOfLast(marina)).not.toContain(`🚫 ${WRITE}`);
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

  test('заявка гостя → экран заявки → «👤 Профиль» → «📥 Отзывы» → «Назад» ×2: профиль подавшего, его отзывы, возврат на заявку', async () => {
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
