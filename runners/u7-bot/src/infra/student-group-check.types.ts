/** Сведения о группе, которые читает проверка: подмножество `ChatFullInfo` Bot API. */
export type StudentGroupInfo = {
  readonly is_forum?: true;
  readonly has_visible_history?: true;
};

/** Узкий порт Bot API для проверки группы студентов (подмножество `Api` grammy). */
export interface StudentGroupApi {
  getChat(chatId: number): Promise<StudentGroupInfo>;
}
