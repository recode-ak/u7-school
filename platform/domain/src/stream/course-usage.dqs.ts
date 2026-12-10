import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import type { ReadonlyAr } from 'dmg-core';
import type { CourseUsage } from './course-usage.types';
import type { StreamAr } from './stream/stream.ar';

/**
 * DQS: использование курса для авторства (DOM-07). «Поток курса» — поток
 * модуля из `moduleIds` курса (DISC-OS-37: модуль в двух курсах учитывается в
 * каждом; поток вне всех курсов — ни в каком). «Проведён» — стартовал
 * (`StreamAr.isConducted`). Набор потоков передаёт вызывающий; только читает.
 * @see platform/domain/docs/stream.md §9
 */
export class CourseUsageDqs {
  constructor(private readonly streams: readonly ReadonlyAr<StreamAr>[]) {}

  /** Шагов в снимке — то, что видит ученик: сумма шагов всех уроков. */
  static stepsOf(snapshot: ContentSnapshot): number {
    return snapshot.reduce(
      (sum, project) =>
        sum +
        project.lessons.reduce(
          (inner, lesson) => inner + lesson.stepIds.length,
          0,
        ),
      0,
    );
  }

  /**
   * `stepsByModule` — шаги модулей курса; модуль без записи — 0 шагов, его
   * потоки всё равно считаются.
   */
  usage(
    moduleIds: readonly string[],
    stepsByModule: Readonly<Record<string, number>>,
  ): CourseUsage {
    const courseModules = new Set(moduleIds);
    const conducted = this.streams.filter(
      (stream) => courseModules.has(stream.moduleId()) && stream.isConducted(),
    );
    return {
      steps: moduleIds.reduce((sum, id) => sum + (stepsByModule[id] ?? 0), 0),
      streams: conducted.length,
      schools: new Set(conducted.map((stream) => stream.view().schoolId)).size,
      mentors: new Set(conducted.map((stream) => stream.mentorId())).size,
    };
  }
}
