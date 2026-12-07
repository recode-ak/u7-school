/** Область меню Bot API, которую трогает бот. */
export type MenuScope = {
  readonly scope: { readonly type: 'default' };
};

/** Узкий порт Bot API для снятия меню команд (подмножество `Api` grammy). */
export interface CommandMenuApi {
  deleteMyCommands(other?: MenuScope): Promise<true>;
}
