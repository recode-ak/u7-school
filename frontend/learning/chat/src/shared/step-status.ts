import { ProgramMarks, type ProgramNodeStatus } from './program-marks';

/** Подписи статуса шага: слово для человека на каждое значение дерева. */
const TEXTS: Readonly<Record<ProgramNodeStatus, string>> = {
  completed: 'Пройден',
  current: 'В процессе',
  locked: 'Закрыт',
};

/**
 * Статус шага у студента в шапке карточки: значок тот же, что у строк
 * программы (`ProgramMarks`), и слово — «Пройден», «В процессе», «Закрыт».
 */
export class StepStatus {
  private constructor(private readonly status: ProgramNodeStatus) {}

  /** Статус по значению дерева прогресса. */
  static of(status: ProgramNodeStatus): StepStatus {
    return new StepStatus(status);
  }

  /** Подпись статуса: «✅ Пройден». */
  get text(): string {
    return `${ProgramMarks.mark(this.status)} ${TEXTS[this.status]}`;
  }
}
