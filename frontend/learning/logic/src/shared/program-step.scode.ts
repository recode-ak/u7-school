import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  ProgramLessonScreenDef,
  ProgramStepScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
  StudyStepScreenDef,
} from '@u7-scl/ui';
import type { DomainError, Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from './learning-subject';
import { StepCard, type StepData } from './step-card';

type Step = typeof ProgramStepScreenDef;

/**
 * Код карточки шага программы — чтение. Данные — общая карточка шага
 * (`StepCard`). Листание и «К уроку» — всем, у кого есть шаг; на текущем шаге
 * живой записи — вход в занятие: «Начать занятие» (`startSession`) или
 * «Продолжить занятие», оба — на этот же шаг в занятии (`studyStep`), где его
 * отмечают.
 *
 * @see ./program-step.scode.test.ts
 */
export class ProgramStepScreenCode extends ScreenCode<Step, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Step, LearningSubject>> = {
    prev: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          ...params,
          stepId: CardGuard.neighbor(
            StepCard.card(data, 'programStep').place.prevId,
            'programStep',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          ...params,
          stepId: CardGuard.neighbor(
            StepCard.card(data, 'programStep').place.nextId,
            'programStep',
          ),
        }),
    },
    toCurrent: {
      done: ({ params, data }) => {
        const current = CardGuard.required(
          data.currentStep,
          'programStep',
          'текущего шага',
        );
        return ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: current.projectId,
          lessonId: current.lessonId,
          stepId: current.stepId,
        });
      },
    },
    begin: {
      command: ({ params, data }) =>
        StepCard.sessionInput(params, data, 'programStep'),
      done: ({ params }) => StudyStepScreenDef.at(params),
    },
    resume: {
      done: ({ params }) => StudyStepScreenDef.at(params),
    },
    toLesson: {
      done: ({ params }) =>
        ProgramLessonScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
        }),
    },
    toStudy: {
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Step, LearningSubject>
  > = {
    prev: ({ data }) => Visible.when(data.step?.place.prevId !== undefined),
    next: ({ data }) => Visible.when(data.step?.place.nextId !== undefined),
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
    begin: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === false),
    resume: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === true),
    toLesson: ({ data }) => Visible.when(data.step !== undefined),
    toStudy: ({ data }) =>
      Visible.when(
        data.step?.status !== undefined &&
          data.step.completion === undefined &&
          data.currentStep === undefined,
      ),
    toProgram: ({ data }) => Visible.when(data.step === undefined),
  };

  override load({
    params,
    read,
    context,
  }: LoadContext<Step, LearningSubject>): Promise<
    Result<StepData, DomainError>
  > {
    return StepCard.load(read, context.subject?.uuid, params, 'programStep');
  }
}
