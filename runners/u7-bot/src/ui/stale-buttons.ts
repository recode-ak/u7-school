import * as v from 'valibot';
import { OPEN_SCHOOL_BOT_STALE_ANSWER } from './open-school-bot.const';
import type { StaleButtonsSpec } from './stale-buttons.types';

/** Нажатие личного чата с данными-строкой; остальные поля апдейта сохраняются. */
const PRESS_SCHEMA = v.looseObject({
  update_id: v.number(),
  callback_query: v.looseObject({
    id: v.string(),
    from: v.looseObject({ id: v.number() }),
    data: v.string(),
    message: v.looseObject({
      chat: v.looseObject({ id: v.number(), type: v.string() }),
    }),
  }),
});

/**
 * Заглушка кнопок прежнего механизма: их данные несут двоеточие, ссылки
 * беседы — только `[a-z0-9]`. Нажатие в своём личном чате получает один ответ
 * и заменяется входом `/start` — человек видит главное меню. Данные кнопки
 * не читаются дальше проверки на двоеточие и в лог не попадают. Остальные
 * апдейты возвращаются как есть.
 */
export class StaleButtons {
  constructor(private readonly spec: StaleButtonsSpec) {}

  /** Апдейт, который идёт дальше; не бросает. */
  async intercept(update: unknown): Promise<unknown> {
    const parsed = v.safeParse(PRESS_SCHEMA, update);
    if (!parsed.success) return update;
    const { update_id, callback_query: press } = parsed.output;
    const chat = press.message.chat;
    const own =
      chat.type === 'private' && chat.id > 0 && press.from.id === chat.id;
    if (!own || !press.data.includes(':')) return update;
    await this.answer(press.id);
    return {
      update_id,
      message: {
        message_id: 0,
        date: 0,
        chat: press.message.chat,
        from: press.from,
        text: '/start',
        entities: [{ type: 'bot_command', offset: 0, length: 6 }],
      },
    };
  }

  /** Ответ на нажатие; отказ порта не бросается, сбой — в лог только именем (в тексте адрес Bot API с токеном). */
  private async answer(press: string): Promise<void> {
    try {
      await this.spec.api.answerCallbackQuery({
        callback_query_id: press,
        text: OPEN_SCHOOL_BOT_STALE_ANSWER,
      });
    } catch (error) {
      this.spec.logger.warn(
        'StaleButtons',
        'ответ на старую кнопку не отправлен',
        {
          error: error instanceof Error ? error.name : typeof error,
        },
      );
    }
  }
}
