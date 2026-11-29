/**
 * Значения из данных экрана для шагов действий: схема данных допускает
 * отсутствие карточки, уровня и соседа, а доступность такие действия прячет —
 * шаг без значения был бы вызовом скрытого действия, дефектом кода.
 */
export class CardGuard {
  private constructor() {}

  /**
   * Значение шага действия; нет — ошибка кода «<экран>: шаг действия без <что>».
   * `what` — родительный падеж того, чего не хватает: «карточки».
   */
  static required<T>(value: T | undefined, screen: string, what: string): T {
    if (value === undefined) {
      throw new Error(`${screen}: шаг действия без ${what}`);
    }
    return value;
  }

  /** Сосед по списку родителя для листания. */
  static neighbor(id: string | undefined, screen: string): string {
    if (id === undefined) {
      throw new Error(`${screen}: листание без соседа`);
    }
    return id;
  }
}
