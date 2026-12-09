import type { PersonVo } from '@u7-scl/ui';

/** Пометка временного имени: человек его ещё не указал. */
const TEMPORARY_MARK = '(имя ещё не указано)';

/** Знаков кода из конца идентификатора: в UUIDv4 и v7 они случайны. */
const CODE_LENGTH = 4;

/**
 * Имя человека для строк экранов — слова чата, общие для модулей (D-OS-8).
 * Пригодное — как есть; временное — с пометкой и опознавателем, по которому
 * человека найдут: ник, а без ника — код из последних знаков идентификатора.
 */
export class PersonLabel {
  private constructor() {}

  /** Подпись человека в одну строку. */
  static of(person: PersonVo): string {
    if (person.nameSource !== 'default') return person.name;
    const marker =
      person.nick === undefined
        ? `№${PersonLabel.code(person.uuid)}`
        : `@${person.nick}`;
    return `${person.name} ${TEMPORARY_MARK} · ${marker}`;
  }

  /** Код человека — последние знаки идентификатора без дефисов. */
  private static code(uuid: string): string {
    return uuid.replaceAll('-', '').slice(-CODE_LENGTH);
  }
}
