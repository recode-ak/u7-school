import type {
  StudentProgress,
  StudentView,
} from '@u7-scl/domain/stream/contract';
import type { ProgramAudience } from './program-source';

/** Расчёты по снимку потока: у `getStudentProgress` они необязательны, у источника — всегда. */
export type ProgressCalc = NonNullable<StudentProgress['progress']>;

/**
 * Что экран прогресса читает один раз: аудитория, поток и его название,
 * запись студента, её расчёты и имя студента (его читают не студенту).
 */
export type ProgressSourceData = {
  readonly audience: ProgramAudience;
  readonly streamId: string;
  readonly student: StudentView;
  readonly calc: ProgressCalc;
  readonly title: string;
  readonly name?: string;
};
