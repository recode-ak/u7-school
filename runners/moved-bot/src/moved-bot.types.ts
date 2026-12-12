/** Чат апдейта: нужен id и вид (`private` — личка). */
export type MovedChat = {
  readonly id: number;
  readonly type: string;
};

/** Сообщение апдейта — то, что из него читает `MovedBot`. */
export type MovedMessage = {
  readonly chat: MovedChat;
  readonly text?: string;
};

/** Апдейт Telegram — поля, которые читает `MovedBot`; `Update` grammy ему соответствует. */
export type MovedUpdate = {
  readonly message?: MovedMessage;
  readonly edited_message?: MovedMessage;
  readonly callback_query?: {
    readonly id: string;
    readonly from: { readonly id: number };
  };
};

/** Ответ старого бота: сообщение с кнопкой-ссылкой; на нажатие кнопки — ещё ответ на нажатие. */
export type MovedReply = {
  readonly chatId: number;
  readonly text: string;
  readonly button: { readonly text: string; readonly url: string };
  /** Есть — ответить на нажатие (`answerCallbackQuery`) строкой `notice`. */
  readonly press?: { readonly id: string; readonly notice: string };
};

/** Новый бот: username из `getMe` его токена. */
export type MovedBotTarget = {
  readonly username: string;
};
