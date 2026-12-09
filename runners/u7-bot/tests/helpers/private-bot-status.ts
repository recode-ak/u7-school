/** id бота в апдейтах `TestUpdates.botAdded/botRemoved` (`TEST_UPDATES.botId`). */
export const PRIVATE_STATUS_BOT = 7_350_007_777;

/** Статус бота в личном чате: заблокирован человеком или снова доступен. */
export type PrivateBotState = 'kicked' | 'member';

/** Личный `my_chat_member`: человек сменил статус бота в чате с ним. */
export type PrivateBotStatusUpdate = {
  readonly update_id: number;
  readonly my_chat_member: {
    readonly chat: { readonly id: number; readonly type: 'private' };
    readonly from: {
      readonly id: number;
      readonly is_bot: boolean;
      readonly first_name: string;
    };
    readonly date: number;
    readonly old_chat_member: {
      readonly user: {
        readonly id: number;
        readonly is_bot: boolean;
        readonly first_name: string;
      };
      readonly status: string;
    };
    readonly new_chat_member: {
      readonly user: {
        readonly id: number;
        readonly is_bot: boolean;
        readonly first_name: string;
      };
      readonly status: PrivateBotState;
    };
  };
};

let nextUpdateId = 90_000;

/**
 * Личный `my_chat_member` человека `user`: `kicked` — заблокировал бота,
 * `member` — разблокировал. Построителя в `TestUpdates` нет: он строит только
 * группы. Функция — апдейт без состояния, как `rawMessage` в тестах гостя.
 */
export function privateBotStatus(
  user: number,
  status: PrivateBotState,
): PrivateBotStatusUpdate {
  nextUpdateId += 1;
  const bot = {
    id: PRIVATE_STATUS_BOT,
    is_bot: true,
    first_name: 'Open School',
  };
  return {
    update_id: nextUpdateId,
    my_chat_member: {
      chat: { id: user, type: 'private' },
      from: { id: user, is_bot: false, first_name: 'Тест' },
      date: 1_700_000_000,
      old_chat_member: {
        user: bot,
        status: status === 'kicked' ? 'member' : 'kicked',
      },
      new_chat_member: { user: bot, status },
    },
  };
}
