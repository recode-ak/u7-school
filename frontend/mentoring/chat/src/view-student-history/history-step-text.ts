import type { LocalZone } from '@u7-scl/kernel';
import type { StudentHistoryScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';
import { StudyDuration } from './study-duration';

type Step = DataOf<typeof StudentHistoryScreenDef>['steps'][number];

/** Место шага, которого больше нет в программе потока. */
const REMOVED_STEP = 'Шаг убран из программы';

/**
 * Текст одного шага истории: место жирным, «Выдан:» и «пройден» или «ещё не
 * пройден», затем «зачтён синхронизацией» или «На шаг ушло:». Даты и время —
 * по зоне места беседы.
 */
export class HistoryStepText {
  constructor(private readonly zone: LocalZone) {}

  /** Шаг новым абзацем в конце текста. */
  appendTo(text: TextBuilder, step: Step): void {
    text.paragraph().bold(step.place ?? REMOVED_STEP);
    text
      .line()
      .bold('Выдан:')
      .text(` ${this.moment(step.issuedAt)}`);
    if (step.completedAt === undefined) {
      text.text(', ещё не пройден');
    } else {
      text.text(`, пройден ${this.moment(step.completedAt)}`);
    }
    if (step.credited) {
      text.line().text('☑️ зачтён синхронизацией');
    } else if (step.studyMs !== undefined) {
      text
        .line()
        .bold('На шаг ушло:')
        .text(` ${StudyDuration.of(step.studyMs)}`);
    }
  }

  private moment(at: number): string {
    return `${this.zone.formatDate(at)} ${this.zone.formatTime(at)}`;
  }
}
