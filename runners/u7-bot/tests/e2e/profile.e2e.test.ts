import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import { type BotPerson, BotWorld } from '../helpers/bot-world';

// Профиль на боевой сборке: «👤 Профиль» главного меню → своя карточка →
// «✏️ Имя» (непригодное имя не принимается, пригодное сохраняется и открывает
// карточку без пометки) → «⚙️ Настройки» → «🕐 Часовой пояс» → выбор города →
// экран с новой зоной. Только проводка: правило имени, строки карточки и
// форма пояса проверены в `frontend/profile` и `frontend/app`. Человек —
// новый: Telegram прислал имя, которое правило не принимает, поэтому у него
// временное «Без имени».

const NEWBIE_TG = 424_243;
const MARKED_LABEL = `👤 ${USER_NAME_DEFAULT} (имя ещё не указано)`;

const PROFILE = '👤 Профиль';
const RENAME = '✏️ Имя';
const SETTINGS = '⚙️ Настройки';
const ZONE = '🕐 Часовой пояс';
const NAME_HINT = 'Напиши своё настоящее имя';
const RENAMED = '✅ Имя сохранено';
const NEW_NAME = 'Марина Иванова';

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
