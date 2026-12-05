import { describe, expect, test } from 'bun:test';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import type { Api } from 'grammy';
import {
  createDevPersonaPanel,
  DEV_PERSONAS,
  DevPersonaBotApi,
  DevPersonaSwitch,
} from './dev-persona';

const DEV_TG = 999_111;

/** Минимальная ctx-заглушка: dev-persona касается только from и message.text. */
function ctxOf(fromId: number | undefined, text?: string) {
  return {
    from: fromId === undefined ? undefined : { id: fromId },
    message: text === undefined ? undefined : { text },
  };
}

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
    const ctx = ctxOf(DEV_TG);
    sw.applyFrom(ctx as never);
    expect(ctx.from?.id).toBe(sw.current.telegramId);
    expect(sw.current.telegramId).toBe(1008);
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

  test('подмена from.id — только для dev-аккаунта', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    sw.handleCommand('/persona marina');
    const stranger = ctxOf(123_456);
    sw.applyFrom(stranger as never);
    expect(stranger.from?.id).toBe(123_456); // чужой tg не трогаем
  });

  test('wrapApi: sendMessage персонам уходит в dev-чат, прочие — как есть', async () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    const sent: Array<{ chatId: number | string; text: string }> = [];
    const edited: number[] = [];
    const api = {
      sendMessage: async (chatId: number | string, text: string) => {
        sent.push({ chatId, text });
        return { message_id: 1 };
      },
      editMessageText: async (chatId: number | string) => {
        edited.push(chatId as number);
        return true;
      },
    } as unknown as Api;

    const wrapped = sw.wrapApi(api);
    await wrapped.sendMessage(1007, 'приглашение Марине'); // персона
    await wrapped.sendMessage(1003, 'приглашение Андрею'); // персона
    await wrapped.sendMessage(777_777, 'реальному юзеру'); // не персона
    await wrapped.sendMessage('-100123', 'в группу'); // группа (строка)
    await wrapped.editMessageText(1004, 5, 'обновлённый экран'); // персона
    await wrapped.editMessageText(777_777, 6, 'обновлённый экран'); // не персона

    expect(sent.map((s) => s.chatId)).toEqual([
      DEV_TG,
      DEV_TG,
      777_777,
      '-100123',
    ]);
    expect(edited).toEqual([DEV_TG, 777_777]);
  });

  test('редирект покрывает всех персон (белый список)', () => {
    const sw = new DevPersonaSwitch(DEV_TG);
    for (const p of DEV_PERSONAS) {
      expect(sw.redirects.get(p.telegramId)).toBe(DEV_TG);
    }
    expect(sw.redirects.get(1006)).toBeUndefined(); // автор курсов — не персона
  });
});

describe('createDevPersonaPanel (точка подключения main.ts)', () => {
  /** Мини-заглушка grammy-bot: собирает middleware, вызывает вручную. */
  function botStub() {
    const middlewares: Array<
      (ctx: object, next: () => Promise<void>) => Promise<void>
    > = [];
    return {
      use(fn: (ctx: object, next: () => Promise<void>) => Promise<void>) {
        middlewares.push(fn);
      },
      async dispatch(ctx: object) {
        let nexted = false;
        for (const fn of middlewares) {
          await fn(ctx, async () => {
            nexted = true;
          });
        }
        return { nexted };
      },
    };
  }

  test('команда /persona от dev: ответ в реальный чат, в домен не уходит', async () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const bot = botStub();
    panel.installCommandInterceptor(bot as never);

    const replies: string[] = [];
    const ctx = {
      ...ctxOf(DEV_TG, '/persona oleg'),
      reply: (t: string) => {
        replies.push(t);
        return Promise.resolve({});
      },
    };
    const { nexted } = await bot.dispatch(ctx);

    expect(replies[0]).toContain('Теперь ты — Олег');
    expect(nexted).toBe(false); // next не вызван — домен не увидит команду
  });

  test('доп. команда dev-режима (/clock): ответ в чат, в домен не уходит', async () => {
    const clock = {
      handleCommand: (t: string) => (t === '/clock' ? '🕰 часы' : null),
    };
    const panel = createDevPersonaPanel(DEV_TG, [clock]);
    const bot = botStub();
    panel.installCommandInterceptor(bot as never);

    const replies: string[] = [];
    const ctx = {
      ...ctxOf(DEV_TG, '/clock'),
      reply: (t: string) => {
        replies.push(t);
        return Promise.resolve({});
      },
    };
    const { nexted } = await bot.dispatch(ctx);

    expect(replies).toEqual(['🕰 часы']);
    expect(nexted).toBe(false);
  });

  test('обычное сообщение от dev: подмена from.id, уходит в домен', async () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const bot = botStub();
    panel.installCommandInterceptor(bot as never);
    panel; // (панель уже установила interceptor с персоной dev)

    const ctx = { ...ctxOf(DEV_TG, 'Мой отзыв о менторе') };
    const { nexted } = await bot.dispatch(ctx);

    expect(ctx.from?.id).toBe(1004); // подменён на Dev
    expect(nexted).toBe(true);
  });

  test('сообщение от чужого пользователя: без подмены, уходит в домен', async () => {
    const panel = createDevPersonaPanel(DEV_TG);
    const bot = botStub();
    panel.installCommandInterceptor(bot as never);

    const ctx = { ...ctxOf(123_456, '/persona oleg') };
    const { nexted } = await bot.dispatch(ctx);

    expect(ctx.from?.id).toBe(123_456); // чужой не подменяется
    expect(nexted).toBe(true); // команда уйдёт в домен как обычный текст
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

  test('sendMessage, editMessageText, editMessageReplyMarkup персоне — в dev-чат', async () => {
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

    expect(
      inner.journal.map(
        (call) => (call.params as { chat_id?: number }).chat_id,
      ),
    ).toEqual([DEV_TG, DEV_TG, DEV_TG]);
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
