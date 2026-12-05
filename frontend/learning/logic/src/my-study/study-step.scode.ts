import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  StepDoneScreenDef,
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
import type { LearningSubject } from '../shared/learning-subject';
import { StepCard, type StepData } from '../shared/step-card';

type Step = typeof StudyStepScreenDef;

/**
 * Код шага занятия — прохождение. Данные — общая карточка шага (`StepCard`),
 * кнопки — только занятия: на текущем шаге живой записи занятие идёт —
 * «✅ Выполнено» (`completeStep`, переход по уровню завершения) и
 * «⏹ Завершить занятие», нет — «▶️ Начать занятие». Не текущий шаг —
 * «К текущему шагу» в занятии; текущего нет — «Моя учёба».
 *
 * @see ./study-step.scode.test.ts
 */
export class StudyStepScreenCode extends ScreenCode<Step, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Step, LearningSubject>> = {
    complete: {
      command: ({ params, data }) => ({
        ...StepCard.sessionInput(params, data, 'studyStep'),
        stepId: params.stepId,
      }),
      done: ({ params }, result) => {
        switch (result.level) {
          case 'step':
            return StudyStepScreenDef.at({
              ...params,
              stepId: result.currentStepId,
            });
          case 'lesson':
            return StepDoneScreenDef.at({
              streamId: params.streamId,
              level: 'lesson',
              projectId: params.projectId,
              lessonId: result.completedLessonId,
            });
          case 'project':
            return StepDoneScreenDef.at({
              streamId: params.streamId,
              level: 'project',
              projectId: result.completedProjectId,
              lessonId: params.lessonId,
            });
          case 'stream':
            return StepDoneScreenDef.at({
              streamId: params.streamId,
              level: 'program',
              projectId: params.projectId,
              lessonId: params.lessonId,
            });
          case 'already_completed':
            return StudyStepScreenDef.at(params);
        }
      },
    },
    begin: {
      command: ({ params, data }) =>
        StepCard.sessionInput(params, data, 'studyStep'),
      done: ({ params }) => StudyStepScreenDef.at(params),
    },
    end: {
      command: ({ params, data }) =>
        StepCard.sessionInput(params, data, 'studyStep'),
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
    toCurrent: {
      done: ({ params, data }) => {
        const current = CardGuard.required(
          data.currentStep,
          'studyStep',
          'текущего шага',
        );
        return StudyStepScreenDef.at({
          streamId: params.streamId,
          projectId: current.projectId,
          lessonId: current.lessonId,
          stepId: current.stepId,
        });
      },
    },
    toStudy: {
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Step, LearningSubject>
  > = {
    complete: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === true),
    end: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === true),
    begin: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === false),
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
    toStudy: ({ data }) =>
      Visible.when(
        data.step?.completion === undefined && data.currentStep === undefined,
      ),
  };

  override load({
    params,
    read,
    context,
  }: LoadContext<Step, LearningSubject>): Promise<
    Result<StepData, DomainError>
  > {
    return StepCard.load(read, context.subject?.uuid, params, 'studyStep');
  }
}
