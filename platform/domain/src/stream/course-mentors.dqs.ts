import type { ReadonlyAr } from 'dmg-core';
import type { ModuleCourses } from './course-mentors.types';
import type { StreamAr } from './stream/stream.ar';

/**
 * DQS «менторы курса» — получатели уведомлений по курсу. Принадлежность
 * модуля курсу решает модуль курсов; сервис спрашивает модули потоков
 * (`moduleIds`) и толкует ответы (`mentorIds`). Статус потока не важен:
 * в счёт идут все менторы, когда-либо ведшие поток. Порядок — первое
 * вхождение в `streams`.
 */
export class CourseMentorsDqs {
  constructor(private readonly streams: readonly ReadonlyAr<StreamAr>[]) {}

  /** Модули потоков без повторов — о них спрашивают модуль курсов. */
  moduleIds(): string[] {
    return [...new Set(this.streams.map((stream) => stream.moduleId()))];
  }

  /**
   * Менторы потоков модулей, которые по `answers` включает курс `courseId`,
   * без повторов, кроме `exceptUserId`. Модуль без ответа — не в курсе.
   */
  mentorIds(
    courseId: string,
    answers: readonly ModuleCourses[],
    exceptUserId?: string,
  ): string[] {
    const included = new Set(
      answers
        .filter((answer) => answer.courseIds.includes(courseId))
        .map((answer) => answer.moduleId),
    );
    const mentors = this.streams
      .filter((stream) => included.has(stream.moduleId()))
      .map((stream) => stream.mentorId())
      .filter((mentorId) => mentorId !== exceptUserId);
    return [...new Set(mentors)];
  }
}
