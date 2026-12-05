import type { ProgramStepScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { TextBuilder } from 'dmg-ui/chat-ui';
import { ProgramCrumbs } from './program-crumbs';
import { ProgressBar } from './progress-bar';
import { SessionTexts } from './session-texts';
import { StepBody } from './step-body';
import { StepStatus } from './step-status';

/** Карточка шага из данных — общая у шага программы и шага занятия. */
type Card = NonNullable<DataOf<typeof ProgramStepScreenDef>['step']>;

/**
 * Текст карточки шага в беседе — один на шаг программы и шаг занятия:
 * крошки до урока, шаг с местом в уроке и тело — текст с разметкой, блок кода
 * или «📎 имя файла». Студенту между крошками и телом — статус шага, полоса
 * урока и строка «занятие не начато» под ними (пока занятия нет); у ментора и
 * гостя их нет. Тело обрезается по лимиту канала с пометкой в конце (CH-01).
 */
export class StepCardText {
  private constructor(private readonly step: Card) {}

  static of(step: Card): StepCardText {
    return new StepCardText(step);
  }

  /** Строит текст карточки. */
  build(): ReturnType<TextBuilder['build']> {
    const step = this.step;
    const text = ProgramCrumbs.of(
      { level: 'step', title: step.title, position: step.place.position },
      step.crumbs,
    ).write(new TextBuilder());
    if (step.status !== undefined) {
      text
        .line()
        .bold('Статус:')
        .text(` ${StepStatus.of(step.status, step.stopped).text}`);
    }
    if (step.lessonProgress !== undefined) {
      text
        .line()
        .bold('📊 Прогресс урока:')
        .text(
          ` ${ProgressBar.of(step.lessonProgress.completed, step.lessonProgress.total).text}`,
        );
    }
    const completion = step.completion;
    if (completion !== undefined && !completion.sessionOpen) {
      text.paragraph().text(SessionTexts.noSessionOnStep);
    }
    const body = StepBody.of(step.body);
    if (!body.empty) body.write(text.paragraph());
    return text.build();
  }
}
