import { describe, expect, test } from 'bun:test';
import { MemoryBotApi } from 'dmg-ui/tg-bot/testing';
import { ChatWrites } from './chat-writes';

// Реестр записей беседы в личные чаты: обёртка порта Bot API отмечает
// `sendMessage` и `editMessageText` с `chat_id` собеседника, `take` читает
// отметку и снимает. По ней диспетчер решает, показала ли беседа экран.

const PERSON = 1001;
const OTHER = 2002;

/** Реестр, порт в памяти и обёртка над ним. */
const rig = () => {
  const writes = new ChatWrites();
  const inner = new MemoryBotApi();
  return { writes, inner, api: writes.wrap(inner) };
};

describe('ChatWrites', () => {
  test('sendMessage в чат собеседника — отметка есть; take читает и снимает', async () => {
    const { writes, api } = rig();

    await api.sendMessage({ chat_id: PERSON, text: 'экран' });

    expect(writes.take(PERSON)).toBe(true);
    expect(writes.take(PERSON)).toBe(false);
  });

  test('editMessageText в чат собеседника — отметка есть', async () => {
    const { writes, api } = rig();
    await api.sendMessage({ chat_id: PERSON, text: 'экран' });
    writes.take(PERSON);

    await api.editMessageText({
      chat_id: PERSON,
      message_id: 1,
      text: 'правка',
    });

    expect(writes.take(PERSON)).toBe(true);
  });

  test('chat_id строкой «1001» — отметка того же собеседника', async () => {
    const { writes, api } = rig();

    await api.sendMessage({ chat_id: '1001' as never, text: 'экран' });

    expect(writes.take(PERSON)).toBe(true);
  });

  test('editMessageReplyMarkup, answerCallbackQuery и прочие методы — без отметки', async () => {
    const { writes, api } = rig();
    await api.sendMessage({ chat_id: OTHER, text: 'экран' });
    writes.take(OTHER);

    await api.editMessageReplyMarkup({ chat_id: PERSON, message_id: 1 });
    await api.answerCallbackQuery({ callback_query_id: 'cq1', text: 'ответ' });
    await api.setMyCommands({
      commands: [{ command: 'start', description: 'меню' }],
    });
    await api.banChatMember({ chat_id: PERSON, user_id: PERSON });
    await api.unbanChatMember({ chat_id: PERSON, user_id: PERSON });
    await api.approveChatJoinRequest({ chat_id: PERSON, user_id: PERSON });

    expect(writes.take(PERSON)).toBe(false);
    expect(writes.take(OTHER)).toBe(false);
  });

  test('запись в чат другого собеседника отмечает только его', async () => {
    const { writes, api } = rig();

    await api.sendMessage({ chat_id: OTHER, text: 'экран' });

    expect(writes.take(PERSON)).toBe(false);
    expect(writes.take(OTHER)).toBe(true);
  });

  test('вызов и ответ проходят внутрь как есть', async () => {
    const { inner, api } = rig();
    const params = { chat_id: PERSON, text: 'экран' };

    const sent = await api.sendMessage(params);
    const answered = await api.answerCallbackQuery({
      callback_query_id: 'cq1',
    });

    expect(inner.journal.map((call) => call.method)).toEqual([
      'sendMessage',
      'answerCallbackQuery',
    ]);
    expect(inner.journal[0]?.params).toBe(params);
    expect(sent).toEqual({
      ok: true,
      result: expect.objectContaining({ text: 'экран' }),
    });
    expect(answered).toEqual({ ok: true, result: true });
  });

  test('отказ Bot API проходит наружу как значение, отметка при этом ставится: попытка показа — показ', async () => {
    const { writes, inner, api } = rig();
    inner.failNext({ error_code: 400, description: 'Bad Request' });

    const result = await api.sendMessage({ chat_id: PERSON, text: 'экран' });

    expect(result).toMatchObject({ ok: false, error_code: 400 });
    expect(writes.take(PERSON)).toBe(true);
  });

  test('chat_id группы (отрицательный) — без отметки', async () => {
    const { writes, api } = rig();

    await api.sendMessage({ chat_id: -100123, text: 'в группу' });

    expect(writes.take(-100123)).toBe(false);
  });
});
