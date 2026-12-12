import { GetCourseUcDef } from '@o-scl/domain/course/contract';
import type { ReadPort } from 'dmg-ui';

/** Чтение названия курса: уведомление объявляет `getCourse` в `reads`. */
type CourseRead = ReadPort<{
  readonly reads: readonly [typeof GetCourseUcDef];
}>;

/**
 * Курс владельца анкеты. Из `ownerInfo` модуль анкет читает только
 * `courseId`; экран и уведомления берут оттуда же только курс: непустую
 * строку `courseId`.
 */
export class OwnerCourse {
  private constructor() {}

  /** Идентификатор курса из `ownerInfo`; не строка, пустая строка или нет ключа — `undefined`. */
  static idOf(
    ownerInfo: Readonly<Record<string, unknown>>,
  ): string | undefined {
    const courseId = ownerInfo.courseId;
    return typeof courseId === 'string' && courseId !== ''
      ? courseId
      : undefined;
  }

  /**
   * Название курса от имени получателя. Курса в `ownerInfo` нет или чтение
   * отказало — `undefined`: курс только украшает текст, доставку он не
   * отменяет.
   */
  static async titleOf(
    ownerInfo: Readonly<Record<string, unknown>>,
    read: CourseRead,
  ): Promise<string | undefined> {
    const courseId = OwnerCourse.idOf(ownerInfo);
    if (courseId === undefined) return undefined;
    const course = await read(GetCourseUcDef, { courseId });
    return course.ok ? course.value.title : undefined;
  }
}
