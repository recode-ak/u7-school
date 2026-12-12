import type { InlineKeyboard } from 'grammy';

/** Часть Bot API, которой шлёт рассылка; `Api` grammy ей соответствует. */
export type MovedMessageApi = {
  sendMessage(
    chatId: number,
    text: string,
    other: { reply_markup: InlineKeyboard },
  ): Promise<unknown>;
};
