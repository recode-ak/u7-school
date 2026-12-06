import type { StepPosition } from '@u7-scl/domain/stream/contract';
import { ProgramTitle } from '@u7-scl/fe-app';

/** Место шага в программе: «Проект · Урок — шаг k/M» с очищенными названиями. */
export class StepPlace {
  private constructor() {}

  /** Подпись места; позиции нет — шага больше нет в программе потока. */
  static of(position: StepPosition | undefined): string | undefined {
    if (position === undefined) return undefined;
    const project = ProgramTitle.clean(position.projectTitle);
    const lesson = ProgramTitle.clean(position.lessonTitle);
    return `${project} · ${lesson} — шаг ${position.stepIndex}/${position.totalSteps}`;
  }
}
