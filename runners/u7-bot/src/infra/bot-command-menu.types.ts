/** Команда меню бота: имя без `/` и описание. */
export type MenuCommand = {
  readonly command: string;
  readonly description: string;
};

/** Область меню Bot API, которую трогает бот. */
export type MenuScope = {
  readonly scope: { readonly type: 'default' | 'all_private_chats' };
};

/** Узкий порт Bot API для меню команд (подмножество `Api` grammy). */
export interface CommandMenuApi {
  deleteMyCommands(other?: MenuScope): Promise<true>;
  setMyCommands(
    commands: readonly MenuCommand[],
    other?: MenuScope,
  ): Promise<true>;
}
