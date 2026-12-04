/** Сведения о группе, которые читает адаптер: подмножество `ChatFullInfo` Bot API. */
export type StudentGroupInfo = {
  readonly is_forum?: true;
  readonly has_visible_history?: true;
};

/** Узкий порт Bot API для настроек группы студентов (подмножество `Api` grammy). */
export interface StudentGroupApi {
  getChat(chatId: number): Promise<StudentGroupInfo>;
}
