import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import { StaleButtons } from './stale-buttons';

// Заглушка кнопок старого механизма: нажатие в личном чате с данными вида
// `код:…` (двоеточие есть только у них; ссылки беседы — `[a-z0-9]`) получает
// один ответ «Кнопка устарела.», а сам апдейт заменяется входом `/start`.
// Данные кнопки не читаются дальше проверки на двоеточие, не исполняются и не
// попадают в лог. Любой другой апдейт возвращается как есть.

const PERSON = 1001;
const OTHER = 1002;
const GROUP = -100_123;
const TOKEN = '123456:AAH-secret_token';
const ANSWER = 'Кнопка устарела.';
const UUID = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';

const updates = new TestUpdates();

const rig = () => {
  const api = new MemoryBotApi();
  const logger = new MemoryLogger();
  const stale = new StaleButtons({ api, logger });
  const answers = () =>
    api.journal.filter((call) => call.method === 'answerCallbackQuery');
  return { api, logger, stale, answers };
};

/** Нажатие `data` на сообщении чата `chat` типа `type` от `from`. */
const pressIn = (
  chat: { id: number; type: string },
  from: number,
  data: unknown,
) => ({
  update_id: 700,
  callback_query: {
    id: 'cq700',
    from: { id: from, is_bot: false, first_name: 'Тест' },
    chat_instance: '-1',
    message: { message_id: 5, date: 0, chat },
    ...(data === undefined ? {} : { data }),
  },
});

describe('StaleButtons: старая кнопка в личном чате', () => {
  test('данные с двоеточием — один ответ «Кнопка устарела.» и вход /start с тем же update_id, чатом и автором', async () => {
    const { stale, answers } = rig();
    const press = updates.press(PERSON, 'school:hub:open:~1', 7);

    const next = await stale.intercept(press);

    expect(answers()).toHaveLength(1);
    expect(answers()[0]?.params).toEqual({
      callback_query_id: press.callback_query.id,
      text: ANSWER,
    });
    expect(next).toMatchObject({
      update_id: press.update_id,
      message: {
        chat: press.callback_query.message.chat,
        from: press.callback_query.from,
        text: '/start',
        entities: [{ type: 'bot_command', offset: 0, length: 6 }],
      },
    });
  });

  test.each([
    'school:hub:open',
    'app:main-menu:~a',
    'course:course-catalog:apply:~fafafafa:~2',
    `stream:inactivity:drop-student-confirm:${UUID}`,
    `learning:step-view:complete:${UUID}:${UUID}`,
    'questionnaire:fill:resume:abc',
    ':',
    'код:',
    ':код',
  ])('данные «%s» — старая кнопка', async (data) => {
    const { stale, answers } = rig();

    const next = await stale.intercept(updates.press(PERSON, data, 7));

    expect(answers()).toHaveLength(1);
    expect(next).toMatchObject({ message: { text: '/start' } });
  });

  test('подставной вход не несёт ни нажатия, ни его данных', async () => {
    const { stale } = rig();
    const code = `peer-review:campaign:list:${UUID}`;

    const next = await stale.intercept(updates.press(PERSON, code, 7));

    expect(next).not.toHaveProperty('callback_query');
    expect(JSON.stringify(next)).not.toContain(code);
    expect(JSON.stringify(next)).not.toContain(UUID);
  });

  test('исходный апдейт не меняется', async () => {
    const { stale } = rig();
    const press = updates.press(PERSON, 'school:hub:open', 7);
    const before = structuredClone(press);

    await stale.intercept(press);

    expect(press).toEqual(before);
  });

  test('лог без данных: ни кода кнопки, ни uuid, ни telegramId', async () => {
    const { stale, logger } = rig();

    await stale.intercept(
      updates.press(PERSON, `stream:view-stream:enroll:${UUID}`, 7),
    );

    const dump = JSON.stringify(logger.records);
    expect(dump).not.toContain('stream:view-stream');
    expect(dump).not.toContain(UUID);
    expect(dump).not.toContain(String(PERSON));
  });

  test('отказ порта на ответ — не бросает, вход /start всё равно идёт дальше', async () => {
    const { api, stale } = rig();
    api.failNext({ error_code: 400, description: 'query is too old' });

    const next = await stale.intercept(updates.press(PERSON, 'app:help', 7));

    expect(next).toMatchObject({ message: { text: '/start' } });
  });

  test('сбой порта на ответ — не бросает; в лог имя ошибки, без текста (адрес Bot API несёт токен)', async () => {
    const { api, stale, logger } = rig();
    api.throwNext(
      new TypeError(`https://api.telegram.org/bot${TOKEN}/answerCallbackQuery`),
    );

    const next = await stale.intercept(
      updates.press(PERSON, `app:help:${UUID}`, 7),
    );

    expect(next).toMatchObject({ message: { text: '/start' } });
    const dump = JSON.stringify(logger.records);
    expect(dump).toContain('TypeError');
    expect(dump).not.toContain(TOKEN);
    expect(dump).not.toContain(UUID);
    expect(dump).not.toContain(String(PERSON));
  });
});

describe('StaleButtons: всё остальное — апдейт как есть, ответа нет', () => {
  test.each(['k3f9a1', 'ab12', '', 'ссылка'])(
    'данные «%s» без двоеточия — ссылка беседы',
    async (data) => {
      const { stale, answers } = rig();
      const press = updates.press(PERSON, data, 7);

      expect(await stale.intercept(press)).toBe(press);
      expect(answers()).toEqual([]);
    },
  );

  test('нажатие в группе, даже со старым кодом', async () => {
    const { stale, answers } = rig();
    const press = pressIn(
      { id: GROUP, type: 'supergroup' },
      PERSON,
      'school:hub:open',
    );

    expect(await stale.intercept(press)).toBe(press);
    expect(answers()).toEqual([]);
  });

  test('нажатие в чужом личном чате: from.id не равен chat.id', async () => {
    const { stale, answers } = rig();
    const press = pressIn(
      { id: OTHER, type: 'private' },
      PERSON,
      'school:hub:open',
    );

    expect(await stale.intercept(press)).toBe(press);
    expect(answers()).toEqual([]);
  });

  test.each([0, -5])('личный чат с неположительным id %i', async (id) => {
    const { stale, answers } = rig();
    const press = pressIn({ id, type: 'private' }, id, 'school:hub:open');

    expect(await stale.intercept(press)).toBe(press);
    expect(answers()).toEqual([]);
  });

  test('нажатие на inline-сообщении: чата нет', async () => {
    const { stale, answers } = rig();
    const press = {
      update_id: 903,
      callback_query: {
        id: 'cq903',
        from: { id: PERSON, is_bot: false, first_name: 'Тест' },
        chat_instance: '-1',
        inline_message_id: 'im1',
        data: 'school:hub:open',
      },
    };

    expect(await stale.intercept(press)).toBe(press);
    expect(answers()).toEqual([]);
  });

  test.each([
    ['без данных', undefined],
    ['данные — число', 42],
    ['данные — null', null],
    ['данные — объект', { data: 'school:hub:open' }],
    ['данные — массив', ['a:b']],
  ])('нажатие: %s', async (_, data) => {
    const { stale, answers } = rig();
    const press = pressIn({ id: PERSON, type: 'private' }, PERSON, data);

    expect(await stale.intercept(press)).toBe(press);
    expect(answers()).toEqual([]);
  });

  test('не нажатие: текст (в том числе с двоеточием), группа, участники, заявка', async () => {
    const { stale, answers } = rig();
    const others: unknown[] = [
      updates.text(PERSON, '/start'),
      updates.text(PERSON, 'school:hub:open'),
      updates.groupText(GROUP, PERSON, 'app:help'),
      updates.joined(GROUP, PERSON, PERSON),
      updates.botAdded(GROUP, PERSON),
      updates.joinRequest(GROUP, PERSON),
    ];

    for (const update of others)
      expect(await stale.intercept(update)).toBe(update);
    expect(answers()).toEqual([]);
  });

  test('не апдейт — как есть, не бросает', async () => {
    const { stale, answers } = rig();
    const broken: unknown[] = [
      null,
      undefined,
      'апдейт',
      42,
      {},
      [],
      { callback_query: 'x' },
    ];

    for (const update of broken)
      expect(await stale.intercept(update)).toBe(update);
    expect(answers()).toEqual([]);
  });
});
