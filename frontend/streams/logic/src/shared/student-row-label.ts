import { ROW_LABEL_LIMIT } from '@u7-scl/fe-app';

/** Имя в подписи, когда профиля нет. */
const NO_NAME = 'Студент';

/**
 * Подпись строки списка студентов: «{значок} {имя} — N%». Длинное имя
 * усекается «…» внутри имени, чтобы вся подпись уложилась в предел кнопки, а
 * процент не потерялся. Знаки считаются символами, а не байтами.
 */
export class StudentRowLabel {
  private constructor() {}

  static of(mark: string, name: string | undefined, percent: number): string {
    const tail = ` — ${percent}%`;
    const head = `${mark} `;
    const room = ROW_LABEL_LIMIT - [...head].length - [...tail].length;
    const chars = [...(name ?? NO_NAME)];
    const fitted =
      chars.length <= room
        ? chars.join('')
        : `${chars.slice(0, room - 1).join('')}…`;
    return `${head}${fitted}${tail}`;
  }
}
