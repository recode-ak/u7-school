/** Источник warn-ов моста: имя мост-контроллера и текст отказа чтения записи. */
export type ActiveStreamLookupSpec = {
  /** Имя мост-контроллера в журнале — источник всех его warn-ов. */
  readonly source: string;
  /** Текст warn-а «живой записи нет из-за отказа чтения»: куда открыт экран. */
  readonly refusal: string;
};
