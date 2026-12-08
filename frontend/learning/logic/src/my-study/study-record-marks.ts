import type { StudentStatus } from '@u7-scl/domain/stream/contract';
import { ProgramTitle } from '@u7-scl/fe-app';

/** Предел подписи кнопки беседы в знаках — тот же, что у названий уровней программы. */
const LABEL_LIMIT = 44;

/** Разделитель названия потока и подписи статуса в строке списка. */
const SEPARATOR = ' · ';

/** Название строки, когда потока в ответе нет: ссылка на него всё равно нужна. */
const NO_TITLE = 'Поток без названия';

/** Значок статуса записи: свой у каждого статуса домена. */
const MARKS: Readonly<Record<StudentStatus, string>> = {
  enrolled: '▶️',
  active: '▶️',
  advanced: '✅',
  not_advanced: '🟡',
  unfinished: '❌',
  abandoned: '🚪',
  requested: '📨',
  declined: '🚫',
};

/** Подпись статуса записи — та же, что у агрегата: человек читает её в списке. */
const TEXTS: Readonly<Record<StudentStatus, string>> = {
  enrolled: 'Зачислен',
  active: 'Учится',
  advanced: 'Пройден',
  not_advanced: 'Пройден, но не освоен',
  unfinished: 'Не пройден',
  abandoned: 'Ушёл',
  requested: 'Заявка',
  declined: 'Заявка отклонена',
};

/**
 * Строка записи в списке хаба учёбы: «<значок> <название потока> · <подпись
 * статуса>». Название режется `ProgramTitle.fit` под остаток строки, подпись
 * статуса остаётся целой; названия потока нет — «Поток без названия».
 */
export class StudyRecordMarks {
  private constructor() {}

  /** Подпись строки списка для потока `title` в статусе `status`. */
  static label(status: StudentStatus, title?: string): string {
    const head = `${MARKS[status]} `;
    const tail = `${SEPARATOR}${TEXTS[status]}`;
    const room = LABEL_LIMIT - head.length - tail.length;
    return `${head}${ProgramTitle.fit(title ?? NO_TITLE, room)}${tail}`;
  }
}
