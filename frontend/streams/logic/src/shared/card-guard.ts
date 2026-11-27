/**
 * Значения из данных экрана для шагов действий: схема данных допускает
 * отсутствие уровня программы, соседа и живой записи, а доступность такие
 * действия прячет — шаг без значения был бы вызовом скрытого действия,
 * дефектом кода.
 */
export class CardGuard {
  private constructor() {}

  /** Уровень программы, найденный в снимке потока. */
  static level<T>(level: T | undefined, screen: string): T {
    if (level === undefined) {
      throw new Error(`${screen}: шаг действия без уровня программы`);
    }
    return level;
  }

  /** Живая запись студента в этом потоке — вход шага «Покинуть учёбу». */
  static studentRecord(id: string | undefined, screen: string): string {
    if (id === undefined) {
      throw new Error(`${screen}: уход без живой записи`);
    }
    return id;
  }

  /** Сосед по списку родителя для листания. */
  static neighbor(id: string | undefined, screen: string): string {
    if (id === undefined) {
      throw new Error(`${screen}: листание без соседа`);
    }
    return id;
  }
}
