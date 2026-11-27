/**
 * Значения из данных карточки для шагов действий: схема данных допускает
 * отсутствие карточки и соседа, а доступность такие действия прячет —
 * шаг без значения был бы вызовом скрытого действия, дефектом кода.
 */
export class CardGuard {
  private constructor() {}

  /** Карточка уровня каталога. */
  static card<T>(card: T | undefined, screen: string): T {
    if (card === undefined) {
      throw new Error(`${screen}: шаг действия без карточки`);
    }
    return card;
  }

  /** Сосед по списку родителя для листания. */
  static neighbor(id: string | undefined, screen: string): string {
    if (id === undefined) {
      throw new Error(`${screen}: листание без соседа`);
    }
    return id;
  }
}
