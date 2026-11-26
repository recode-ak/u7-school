import type { ReadonlyAr } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';

/**
 * DQS «менторы курса» (Р-10): модули потоков и менторы потоков модулей курса.
 * Принадлежность модуля курсу решает модуль курсов — сюда приходит уже
 * готовый список модулей курса. Статус потока не важен: в счёт идут все
 * менторы, когда-либо ведшие поток. Порядок — первое вхождение в `streams`.
 */
export class CourseMentorsDqs {
  constructor(private readonly streams: readonly ReadonlyAr<StreamAr>[]) {}

  /** Модули потоков без повторов. */
  moduleIds(): string[] {
    return [...new Set(this.streams.map((stream) => stream.moduleId()))];
  }

  /** Менторы потоков модулей из `includedModuleIds` без повторов, кроме `exceptUserId`. */
  mentorIds(
    includedModuleIds: readonly string[],
    exceptUserId?: string,
  ): string[] {
    const mentors = this.streams
      .filter((stream) => includedModuleIds.includes(stream.moduleId()))
      .map((stream) => stream.mentorId())
      .filter((mentorId) => mentorId !== exceptUserId);
    return [...new Set(mentors)];
  }
}
