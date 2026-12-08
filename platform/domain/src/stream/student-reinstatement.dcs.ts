import type { RejectOf, Result, Timestamp } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';
import type { StudentAr, StudentArDef } from './student/student.ar';

/**
 * Возврат выбывшего в поток с согласованием по снимку контента: пока студент
 * вне потока, синхронизация контента его не видит, и текущий шаг мог выпасть
 * из снимка (иначе вернувшийся застрял бы на `STEP_NOT_IN_STREAM`).
 */
export class StudentReinstatementDcs {
  constructor(
    private readonly stream: StreamAr,
    private readonly student: StudentAr,
  ) {}

  /**
   * Возвращает студента с шага `resumeStepId`: текущий, если он в снимке;
   * иначе первый незавершённый шаг снимка; незавершённых нет (программа
   * пройдена или снимок пуст) — текущий: запись ждёт итога от ментора.
   */
  reinstate(
    at: Timestamp,
  ): Result<void, RejectOf<typeof StudentArDef, 'reinstate'>> {
    return this.student.reinstate(this.resumeStepId(), at);
  }

  private resumeStepId(): string {
    const current = this.student.currentStepId();
    if (this.stream.hasStep(current)) return current;
    const first = this.stream.firstStepId();
    if (first === undefined) return current;
    const open = [first, ...this.stream.stepsAfter(first)].find(
      (stepId) => !this.student.hasCompleted(stepId),
    );
    return open ?? current;
  }
}
