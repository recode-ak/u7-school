/** Имя человека группы в тексте: `Имя (@ник)`, ника нет — `Имя`; имени нет — пусто. */
export class GroupPerson {
  private constructor() {}

  static label(name: string | undefined, nick: string | undefined): string {
    if (name === undefined) return '';
    return nick === undefined ? name : `${name} (@${nick})`;
  }
}
