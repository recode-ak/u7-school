import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  type UiChatPerson,
  UiChatWorld,
} from '../../tests/helpers/ui-chat-world';

// Сценарий экранов школы на порте Bot API: апдейты
// Telegram через `TelegramUpdates` в узел бесед `openSchoolBot` на
// `MemoryBotApi`, домен — боевая сборка над миром `core-education` (в нём
// три отзыва студентов о менторах в потоках школы). Проверки — в терминах
// Telegram: текст, сущности, кнопки, правка на месте. Вход `start` — главное
// меню, хаб школы открывается из него кнопкой «🏫 Школа» правкой того же
// сообщения.

/** Зарегистрированный человек мира: отзывы читает вызывающий `user`. */
const PERSON_TG = 1001;

const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;

/** «i/N» заголовка отзывов. */
const counterOf = (text: string) => {
  const match = /💬 Отзывы о школе · (\d+)\/(\d+)/.exec(text);
  if (match === null) throw new Error(`нет индикатора в «${text}»`);
  return { index: Number(match[1]), total: Number(match[2]) };
};

/** `/start` → главное меню → «🏫 Школа»: хаб правкой сообщения меню. */
const openHub = async (person: UiChatPerson): Promise<void> => {
  await person.say('/start');
  await person.press('🏫 Школа');
};

describe('экраны школы на Telegram', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('school-screens-story');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('/start → «🏫 Школа» — хаб: правка сообщения меню без ссылки на сообщество, кнопка «Сообщество» и кнопки разделов', async () => {
    const person = world.person(PERSON_TG);

    await openHub(person);

    const sent = person.calls().filter((call) => call.method === 'sendMessage');
    expect(sent).toHaveLength(1);
    const hub = person.calls().at(-1);
    if (hub?.method !== 'editMessageText') {
      throw new Error('хаб — не правка сообщения');
    }
    expect(hub.params.message_id).toBe(person.place().message_id);
    expect(hub.params.text).toContain(HUB_TITLE);
    expect(hub.params.text).not.toContain('Сообщество школы');
    // Только жирное: заголовок и подпись «Наши менторы:», ссылки нет.
    const types = (hub.params.entities ?? []).map((entity) => entity.type);
    expect(types).toEqual(['bold', 'bold']);
    expect(person.labels()).toEqual(
      expect.arrayContaining([
        '📚 Потоки',
        '👥 Сообщество',
        '💬 Отзывы',
        'ℹ️ Инфо',
        '↩️ Главное меню',
      ]),
    );
  });

  test('«Отзывы» — карточка 1/N, «След.» правит то же сообщение, последняя без «След.», «Пред.» назад', async () => {
    const person = world.person(PERSON_TG);
    await openHub(person);

    await person.press('💬 Отзывы');
    const first = person.place();
    const { index, total } = counterOf(first.text);
    expect(index).toBe(1);
    expect(total).toBe(3);
    expect(person.labels()).not.toContain('◀️ Пред.');
    expect(person.labels()).toContain('След. ▶️');

    const pressed = await person.press('След. ▶️');
    expect(person.calls().at(-1)).toEqual(
      expect.objectContaining({
        method: 'editMessageText',
        params: expect.objectContaining({
          chat_id: PERSON_TG,
          message_id: pressed.message_id,
        }),
      }),
    );
    expect(person.place().message_id).toBe(pressed.message_id);
    expect(counterOf(person.place().text)).toEqual({ index: 2, total });

    for (let i = 2; i < total; i += 1) await person.press('След. ▶️');
    expect(counterOf(person.place().text)).toEqual({ index: total, total });
    expect(person.labels()).not.toContain('След. ▶️');

    await person.press('◀️ Пред.');
    expect(counterOf(person.place().text)).toEqual({
      index: total - 1,
      total,
    });
  });

  test('«Назад» из отзывов — хаб, «ℹ️ Инфо» — сведения, оттуда снова хаб', async () => {
    const person = world.person(PERSON_TG);
    await openHub(person);
    await person.press('💬 Отзывы');

    await person.press('Назад');
    expect(person.place().text).toContain(HUB_TITLE);

    await person.press('ℹ️ Инфо');
    const info = person.place().text;
    expect(info).toContain(TEST_SCHOOL.name);
    expect(info).toContain('📍 Адрес:');
    expect(info).toContain('📞 Телефон:');
    expect(info).toContain(TEST_SCHOOL.contacts.phone);
    // У школы мира сайта нет — строки «Сайт» нет.
    expect(info).not.toContain('Сайт');
    // «Назад» — автокнопка беседы при непустом пути (D-UI-108).
    expect(person.labels()).toContain('Назад');

    await person.press('Назад');
    expect(person.place().text).toContain(HUB_TITLE);
  });

  test('отзывы: «След.» → «Назад» → хаб — замена страницы, а не возврат на предыдущую', async () => {
    const person = world.person(PERSON_TG);
    await openHub(person);
    await person.press('💬 Отзывы');
    await person.press('След. ▶️');
    expect(counterOf(person.place().text)).toEqual({ index: 2, total: 3 });

    await person.press('Назад');

    const hub = person.place().text;
    expect(hub).toContain(HUB_TITLE);
    expect(hub).not.toMatch(/· \d+\/\d+/);
  });

  test('хаб → Сообщество → /back → хаб', async () => {
    const person = world.person(PERSON_TG);
    await openHub(person);
    await person.press('👥 Сообщество');
    expect(person.place().text).toContain('👥 Сообщество школы');
    expect(person.labels()).toContain('Назад');

    await person.say('/back');

    expect(person.place().text).toContain(HUB_TITLE);
  });
});
