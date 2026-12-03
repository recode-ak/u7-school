import type {
  AnswerCallbackQueryParams,
  ApproveChatJoinRequestParams,
  BanChatMemberParams,
  BotApi,
  BotApiResult,
  CreateForumTopicParams,
  DeclineChatJoinRequestParams,
  DeleteForumTopicParams,
  EditForumTopicParams,
  EditMessageReplyMarkupParams,
  EditMessageTextParams,
  SendMessageParams,
  SetMyCommandsParams,
  UnbanChatMemberParams,
} from 'dmg-ui/tg-bot';

/**
 * Реестр записей беседы в личные чаты: по нему диспетчер узнаёт, показала ли
 * беседа экран собеседнику в этом апдейте. Отмечают только `sendMessage` и
 * `editMessageText` (текст экрана); ответ на нажатие и правка клавиатуры экрана
 * не показывают. Отметка ставится и при неуспешной отправке: попытка показа
 * считается показом. Группы (`chat_id` < 0) не отмечаются. `wrap` — обёртка порта `BotApi`, `take` читает отметку и снимает.
 * @see runners/u7-bot/src/bridge/chat-writes.test.ts
 */
export class ChatWrites {
  private readonly written = new Set<number>();

  /** Порт с отметкой записей; вызов и ответ проходят внутрь как есть. */
  wrap(api: BotApi): BotApi {
    return new MarkingBotApi(api, (chat) => this.mark(chat));
  }

  /** Была ли запись собеседнику с прошлого чтения; отметка снимается. */
  take(person: number): boolean {
    return this.written.delete(person);
  }

  private mark(chat: unknown): void {
    const id = typeof chat === 'string' ? Number(chat) : chat;
    if (typeof id === 'number' && Number.isInteger(id) && id > 0) {
      this.written.add(id);
    }
  }
}

/** Порт `BotApi`, отмечающий запись экрана в чат; прочие методы — без отметки. */
class MarkingBotApi implements BotApi {
  constructor(
    private readonly api: BotApi,
    private readonly mark: (chat: unknown) => void,
  ) {}

  sendMessage(params: SendMessageParams): Promise<BotApiResult<unknown>> {
    this.mark(params.chat_id);
    return this.api.sendMessage(params);
  }

  editMessageText(
    params: EditMessageTextParams,
  ): Promise<BotApiResult<unknown>> {
    this.mark(params.chat_id);
    return this.api.editMessageText(params);
  }

  editMessageReplyMarkup(
    params: EditMessageReplyMarkupParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.editMessageReplyMarkup(params);
  }

  answerCallbackQuery(
    params: AnswerCallbackQueryParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.answerCallbackQuery(params);
  }

  setMyCommands(params: SetMyCommandsParams): Promise<BotApiResult<unknown>> {
    return this.api.setMyCommands(params);
  }

  banChatMember(params: BanChatMemberParams): Promise<BotApiResult<unknown>> {
    return this.api.banChatMember(params);
  }

  unbanChatMember(
    params: UnbanChatMemberParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.unbanChatMember(params);
  }

  approveChatJoinRequest(
    params: ApproveChatJoinRequestParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.approveChatJoinRequest(params);
  }

  declineChatJoinRequest(
    params: DeclineChatJoinRequestParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.declineChatJoinRequest(params);
  }

  createForumTopic(
    params: CreateForumTopicParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.createForumTopic(params);
  }

  editForumTopic(params: EditForumTopicParams): Promise<BotApiResult<unknown>> {
    return this.api.editForumTopic(params);
  }

  deleteForumTopic(
    params: DeleteForumTopicParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.deleteForumTopic(params);
  }
}
