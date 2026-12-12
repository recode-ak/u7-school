import { describe, expect, test } from 'bun:test';
import { GrammyError, HttpError, type InlineKeyboard } from 'grammy';
import { MovedBot } from './moved-bot';
import { TelegramMovedSender } from './telegram-moved-sender';

const refusal = (
  error_code: number,
  description: string,
  parameters: { retry_after?: number } = {},
) =>
  new GrammyError(
    'отказ',
    { ok: false, error_code, description, parameters },
    'sendMessage',
    {},
  );

const senderThat = (fail?: unknown) => {
  const sent: { chatId: number; text: string; url: string }[] = [];
  const api = {
    sendMessage: async (
      chatId: number,
      text: string,
      other: { reply_markup: InlineKeyboard },
    ) => {
      if (fail !== undefined) throw fail;
      const button = other.reply_markup.inline_keyboard[0]?.[0];
      sent.push({
        chatId,
        text,
        url: button !== undefined && 'url' in button ? button.url : '',
      });
      return {};
    },
  };
  const moved = new MovedBot({ username: 'o_scl_bot' });
  return { sent, sender: new TelegramMovedSender(api, moved) };
};

describe('TelegramMovedSender — отправка рассылки через Bot API', () => {
  test('доставлено — текст рассылки с кнопкой на новый бот', async () => {
    const { sender, sent } = senderThat();

    expect(await sender.send(42)).toEqual({ kind: 'sent' });
    expect(sent[0]?.chatId).toBe(42);
    expect(sent[0]?.text).toContain('@o_scl_bot');
    expect(sent[0]?.url).toBe('https://t.me/o_scl_bot');
  });

  test('403 — заблокировал бота или не писал ему', async () => {
    const { sender } = senderThat(
      refusal(403, 'Forbidden: bot was blocked by the user'),
    );

    expect(await sender.send(42)).toEqual({ kind: 'blocked' });
  });

  test('429 — повторить через retry_after', async () => {
    const { sender } = senderThat(
      refusal(429, 'Too Many Requests', { retry_after: 7 }),
    );

    expect(await sender.send(42)).toEqual({ kind: 'retry', after: 7 });
  });

  test('другой отказ — код и описание', async () => {
    const { sender } = senderThat(refusal(400, 'Bad Request: chat not found'));

    expect(await sender.send(42)).toEqual({
      kind: 'failed',
      reason: '400 Bad Request: chat not found',
    });
  });

  test('сбой сети — повторить: адресат не теряется', async () => {
    const { sender } = senderThat(
      new HttpError('сеть', new Error('https://api.telegram.org/botSECRET/')),
    );

    expect(await sender.send(42)).toEqual({
      kind: 'retry',
      after: TelegramMovedSender.TRANSIENT_RETRY_SECONDS,
    });
  });

  test('5xx Telegram — повторить', async () => {
    const { sender } = senderThat(refusal(502, 'Bad Gateway'));

    expect(await sender.send(42)).toEqual({
      kind: 'retry',
      after: TelegramMovedSender.TRANSIENT_RETRY_SECONDS,
    });
  });
});
