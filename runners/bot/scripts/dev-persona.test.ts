import { describe, expect, test } from 'bun:test';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import {
  createDevPersonaPanel,
  DEV_PERSONAS,
  DevPersonaBotApi,
  DevPersonaSwitch,
} from './dev-persona';

const DEV_TG = 999_111;
const STRANGER = 123_456;
const GROUP = -100_123;

const updates = new TestUpdates();

/** Автор и чат подменённого апдейта-текста. */
const authorOf = (update: unknown) =>
  (update as ReturnType<TestUpdates['text']>).message.from.id;

describe('DevPersonaSwitch', () => {
  test('по умолчанию — первая персона (dev)', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    expect(sw.current.key).toBe('dev');
    expect(sw.current.telegramId).toBe(1004);
  });

  test('/persona без аргумента — список с текущей ролью', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const reply = sw.handleCommand('/persona');
    expect(reply).toContain(`Текущая роль: ${sw.current.name}`);
    expect(reply).toContain('/persona marina');
    // роль не сменилась
    expect(sw.current.key).toBe('dev');
  });

  test('/persona <ключ> — переключение; домен дальше видит персону', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const reply = sw.handleCommand('/persona oleg');
    expect(reply).toContain('Теперь ты — Олег');
    expect(sw.current.telegramId).toBe(1008);
    expect(authorOf(sw.substitute(updates.text(DEV_TG, 'привет')))).toBe(1008);
  });

  test('неизвестный ключ — подсказка, роль не меняется', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const reply = sw.handleCommand('/persona nobody');
    expect(reply).toContain('Не знаю роль «nobody»');
    expect(sw.current.key).toBe('dev');
  });

  test('обычный текст — не команда (null), проходит в домен', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    expect(sw.handleCommand('Ментор спокойно разбирал ошибки')).toBeNull();
    expect(sw.handleCommand('/start')).toBeNull();
  });

  test('редирект покрывает всех персон (белый список)', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    for (const p of DEV_PERSONAS) {
      expect(sw.redirects.get(p.telegramId)).toBe(DEV_TG);
    }
    expect(sw.redirects.get(1006)).toBeUndefined(); // автор курсов — не персона
  });
});

describe('createDevPersonaPanel.command (точка подключения main.ts)', () => {
  test('/persona от dev: ответ команды, роль сменилась — подмена даёт персону', () => {
    const panel = createDevPersonaPanel(DEV_TG);

    const reply = panel.command(updates.text(DEV_TG, '/persona oleg'));

    expect(reply).toContain('Теперь ты — Олег');
    expect(authorOf(panel.substitute(updates.text(DEV_TG, 'привет')))).toBe(
      1008,
    );
  });

  test('/persona без аргумента — список ролей, роль не меняется', () => {
    const panel = createDevPersonaPanel(DEV_TG);

    const reply = panel.command(updates.text(DEV_TG, '/persona'));

    expect(reply).toContain('Текущая роль: ');
    expect(reply).toContain('/persona marina');
    expect(authorOf(panel.substitute(updates.text(DEV_TG, 'привет')))).toBe(
      1004,
    );
  });

  test('доп. команда dev-режима (/clock): ответ в чат', () => {
    const clock = {
      handleCommand: (t: string) => (t === '/clock' ? '🕰 часы' : null),
    };
    const panel = createDevPersonaPanel(DEV_TG, [clock]);

    expect(panel.command(updates.text(DEV_TG, '/clock'))).toBe('🕰 часы');
  });

  test('обычный текст от dev — не команда: null, роль не меняется', () => {
    const panel = createDevPersonaPanel(DEV_TG);

    expect(
      panel.command(updates.text(DEV_TG, 'Мой отзыв о менторе')),
    ).toBeNull();
    expect(panel.command(updates.text(DEV_TG, '/start'))).toBeNull();
    expect(authorOf(panel.substitute(updates.text(DEV_TG, 'привет')))).toBe(
      1004,
    );
  });

  test('команда от чужого пользователя — null: роль не меняется', () => {
    const panel = createDevPersonaPanel(DEV_TG);

    expect(panel.command(updates.text(STRANGER, '/persona oleg'))).toBeNull();
    expect(authorOf(panel.substitute(updates.text(DEV_TG, 'привет')))).toBe(
      1004,
    );
  });

  test('команда в группе от dev — null: панель отвечает только в личном чате', () => {
    const panel = createDevPersonaPanel(DEV_TG);

    expect(
      panel.command(updates.groupText(GROUP, DEV_TG, '/persona oleg')),
    ).toBeNull();
    expect(authorOf(panel.substitute(updates.text(DEV_TG, 'привет')))).toBe(
      1004,
    );
  });

  test('нажатие и вложение от dev — не команда: null', () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const photo = {
      update_id: 5,
      message: {
        message_id: 1,
        date: 0,
        chat: { id: DEV_TG, type: 'private' },
        from: { id: DEV_TG, is_bot: false, first_name: 'Dev' },
        photo: [{ file_id: 'f1', file_unique_id: 'u1', width: 9, height: 9 }],
      },
    };

    expect(panel.command(updates.press(DEV_TG, '/persona oleg', 1))).toBeNull();
    expect(panel.command(photo)).toBeNull();
  });

  test('не апдейт — null, не бросает', () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const broken: unknown[] = [
      null,
      undefined,
      'апдейт',
      42,
      {},
      { update_id: 1 },
    ];

    expect(broken.map((update) => panel.command(update))).toEqual(
      broken.map(() => null),
    );
  });
});

describe('DevPersonaSwitch.substitute (половина dmg-ui)', () => {
  const PERSONA_TG = 1004;

  test('message и callback_query от dev — from.id и chat.id персоны', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const updates = new TestUpdates();

    const text = sw.substitute(updates.text(DEV_TG, '/start')) as ReturnType<
      TestUpdates['text']
    >;
    const press = sw.substitute(updates.press(DEV_TG, 'ab12', 3)) as ReturnType<
      TestUpdates['press']
    >;

    expect(text.message.from.id).toBe(PERSONA_TG);
    expect(text.message.chat.id).toBe(PERSONA_TG);
    expect(press.callback_query.from.id).toBe(PERSONA_TG);
    expect(press.callback_query.message.chat.id).toBe(PERSONA_TG);
  });

  test('подмена убирает ник автора: ник dev-аккаунта не должен попасть в запись персоны', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const updates = new TestUpdates();
    const dev = updates.text(DEV_TG, '/start');
    const press = updates.press(DEV_TG, 'ab12', 3);
    const withNick = <T extends { from: object }>(source: T) => ({
      ...source,
      from: { ...source.from, username: 'dev_account' },
    });

    const text = sw.substitute({
      ...dev,
      message: withNick(dev.message),
    }) as ReturnType<TestUpdates['text']>;
    const pressed = sw.substitute({
      ...press,
      callback_query: withNick(press.callback_query),
    }) as ReturnType<TestUpdates['press']>;

    expect(text.message.from).not.toHaveProperty('username');
    expect(pressed.callback_query.from).not.toHaveProperty('username');
  });

  test('чужой отправитель — без изменений, исходный апдейт не изменён', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const updates = new TestUpdates();
    const stranger = updates.text(123_456, 'привет');
    const fromDev = updates.text(DEV_TG, 'привет');
    const before = structuredClone(fromDev);

    expect(sw.substitute(stranger)).toEqual(stranger);
    sw.substitute(fromDev);

    expect(fromDev).toEqual(before);
  });

  test('панель отдаёт substitute и wrapBotApi той же персоны', async () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const inner = new MemoryBotApi();

    const text = panel.substitute(
      new TestUpdates().text(DEV_TG, 'привет'),
    ) as ReturnType<TestUpdates['text']>;
    await panel.wrapBotApi(inner).sendMessage({
      chat_id: text.message.chat.id,
      text: 'ответ',
    });

    expect(text.message.chat.id).toBe(PERSONA_TG);
    expect(inner.journal.map((call) => call.params)).toEqual([
      { chat_id: DEV_TG, text: 'ответ' },
    ]);
  });
});

describe('DevPersonaBotApi (порт dmg-ui)', () => {
  const PERSONA_TG = 1007;

  const setup = () => {
    const inner = new MemoryBotApi();
    const sw = new DevPersonaSwitch(DEV_TG);
    return { inner, api: new DevPersonaBotApi(inner, sw.redirects) };
  };

  test('sendMessage, editMessageText, editMessageReplyMarkup, deleteMessage персоне — в dev-чат', async () => {
    const { inner, api } = setup();
    await api.sendMessage({ chat_id: PERSONA_TG, text: 'один' });
    await api.editMessageText({
      chat_id: PERSONA_TG,
      message_id: 1,
      text: 'два',
    });
    await api.editMessageReplyMarkup({
      chat_id: PERSONA_TG,
      message_id: 1,
      reply_markup: { inline_keyboard: [] },
    });
    await api.deleteMessage({ chat_id: PERSONA_TG, message_id: 1 });

    expect(
      inner.journal.map(
        (call) => (call.params as { chat_id?: number }).chat_id,
      ),
    ).toEqual([DEV_TG, DEV_TG, DEV_TG, DEV_TG]);
  });

  test('чужой chat_id и answerCallbackQuery — как есть', async () => {
    const { inner, api } = setup();
    await api.sendMessage({ chat_id: 777_777, text: 'реальному человеку' });
    await api.answerCallbackQuery({ callback_query_id: 'cq1' });

    expect(inner.journal.map((call) => call.params)).toEqual([
      { chat_id: 777_777, text: 'реальному человеку' },
      { callback_query_id: 'cq1' },
    ]);
  });
});
