import type { StepView } from '@u7-scl/domain/course/contract';
import { GetStreamStepUcDef } from '@u7-scl/domain/stream/contract';
import { CardGuard, Visible } from '@u7-scl/fe-app';
import type { ProgramPlaceData } from '@u7-scl/ui';
import {
  ProgramLessonScreenDef,
  ProgramStepScreenDef,
  StepDoneScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from './learning-subject';
import { ProgramSource } from './program-source';
import { ProgramTitle } from './program-title';
import type { ProgramTree } from './program-tree';

type Step = typeof ProgramStepScreenDef;
type StepData = DataOf<Step>;
type StepCard = NonNullable<StepData['step']>;
type StepPlace = StepCard['place'];
type StepBody = StepCard['body'];

/** Предел названия предка в крошках: длиннее — обрезано по слову. */
const MAX_CRUMB_LENGTH = 34;

/**
 * Код карточки шага: крошки до урока, место шага в уроке и тело. Шаг ищется в
 * снимке потока до чтения тела: гостю и шагу не из снимка данных нет вовсе
 * («⚠️ Шаг не найден или недоступен»). Студенту закрытый деревом шаг тоже
 * данных не даёт — тело читает `getStreamStep`, а листание не ведёт на
 * закрытый сосед; статусы экран не пересчитывает (DOM-18). Состояние карточки
 * выбирают аудитория, запись, дерево и занятие: `completion` — только на
 * текущем шаге живой записи, `sessionOpen` решает, что предложить — отметить
 * шаг или начать занятие, — а `currentStep` появляется, когда он не совпадает
 * с шагом.
 *
 * @see ./program-step.scode.test.ts
 */
export class ProgramStepScreenCode extends ScreenCode<Step, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Step, LearningSubject>> = {
    complete: {
      command: ({ params, data }) => ({
        studentId: CardGuard.required(
          ProgramStepScreenCode.card(data).completion?.studentId,
          'programStep',
          'записи студента',
        ),
        streamId: params.streamId,
        stepId: params.stepId,
      }),
      done: ({ params }, result) => {
        switch (result.level) {
          case 'step':
            return ProgramStepScreenDef.at({
              streamId: params.streamId,
              projectId: params.projectId,
              lessonId: params.lessonId,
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
            return ProgramStepScreenDef.at({
              streamId: params.streamId,
              projectId: params.projectId,
              lessonId: params.lessonId,
              stepId: params.stepId,
            });
        }
      },
    },
    prev: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
          stepId: CardGuard.neighbor(
            ProgramStepScreenCode.card(data).place.prevId,
            'programStep',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
          stepId: CardGuard.neighbor(
            ProgramStepScreenCode.card(data).place.nextId,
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
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
    begin: {
      command: ProgramStepScreenCode.sessionInput,
      done: ({ params }) => ProgramStepScreenDef.at(params),
    },
    end: {
      command: ProgramStepScreenCode.sessionInput,
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
    toStudy: {
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
    toLesson: {
      done: ({ params }) =>
        ProgramLessonScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
        }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Step, LearningSubject>
  > = {
    complete: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === true),
    begin: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === false),
    end: ({ data }) =>
      Visible.when(data.step?.completion?.sessionOpen === true),
    prev: ({ data }) =>
      Visible.when(
        data.step?.completion === undefined &&
          data.step?.place.prevId !== undefined,
      ),
    next: ({ data }) =>
      Visible.when(
        data.step?.completion === undefined &&
          data.step?.place.nextId !== undefined,
      ),
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
    toProgram: ({ data }) => Visible.when(data.step === undefined),
    toStudy: ({ data }) =>
      Visible.when(
        data.step?.status !== undefined &&
          data.step.completion === undefined &&
          data.currentStep === undefined,
      ),
    toLesson: ({ data }) =>
      Visible.when(data.step !== undefined && data.step.status === undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Step, LearningSubject>): Promise<
    Result<StepData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const currentStep = ProgramStepScreenCode.currentStep(source.value, params);
    const at = source.value.step(
      params.projectId,
      params.lessonId,
      params.stepId,
    );
    if (at === undefined || source.value.audience === 'guest') {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    const tree =
      source.value.audience === 'student'
        ? CardGuard.required(
            source.value.tree,
            'programStep',
            'уровня программы',
          )
        : undefined;
    const place =
      tree === undefined
        ? at.place
        : ProgramStepScreenCode.openPlace(tree, params, at.place);
    if (place === undefined) {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    const step = await read(GetStreamStepUcDef, {
      streamId: params.streamId,
      stepId: params.stepId,
    });
    if (!step.ok) return step;
    const card: StepCard = {
      crumbs: [
        {
          level: 'project',
          title: ProgramStepScreenCode.crumb(at.project.projectTitle),
          position: at.projectPlace.position,
        },
        {
          level: 'lesson',
          title: ProgramStepScreenCode.crumb(at.lesson.lessonTitle),
          position: at.lessonPlace.position,
        },
      ],
      title: ProgramTitle.clean(step.value.description),
      place,
      body: ProgramStepScreenCode.body(step.value),
    };
    if (tree === undefined) {
      return ok({
        step: card,
        ...(currentStep === undefined ? {} : { currentStep }),
      });
    }
    const node = CardGuard.required(
      tree.step(params.projectId, params.lessonId, params.stepId),
      'programStep',
      'шага дерева',
    );
    const lesson = CardGuard.required(
      tree.lesson(params.projectId, params.lessonId),
      'programStep',
      'урока дерева',
    );
    const student = source.value.student;
    return ok({
      step: {
        ...card,
        status: node.status,
        ...(source.value.stopped(node.status) ? { stopped: true } : {}),
        lessonProgress: {
          completed: lesson.completedSteps,
          total: lesson.totalSteps,
        },
        ...(student?.inProgress === true && node.status === 'current'
          ? {
              completion: {
                studentId: student.uuid,
                sessionOpen: source.value.session?.open !== undefined,
              },
            }
          : {}),
      },
      ...(currentStep === undefined ? {} : { currentStep }),
    });
  }

  /** Текущий шаг живой записи, когда он не совпадает с шагом карточки. */
  private static currentStep(
    source: ProgramSource,
    params: { readonly stepId: string },
  ) {
    const current = source.currentStep();
    return current === undefined || current.stepId === params.stepId
      ? undefined
      : current;
  }

  /** Место шага для студента; `undefined` — шаг закрыт деревом. */
  private static openPlace(
    tree: ProgramTree,
    params: {
      readonly projectId: string;
      readonly lessonId: string;
      readonly stepId: string;
    },
    place: ProgramPlaceData,
  ): StepPlace | undefined {
    const node = tree.step(params.projectId, params.lessonId, params.stepId);
    if (node === undefined || node.status === 'locked') return undefined;
    const next =
      place.nextId === undefined
        ? undefined
        : tree.step(params.projectId, params.lessonId, place.nextId);
    return {
      position: place.position,
      ...(place.prevId === undefined ? {} : { prevId: place.prevId }),
      ...(next === undefined || next.status === 'locked'
        ? {}
        : { nextId: next.stepId }),
    };
  }

  /** Название предка в крошке: очищено и подогнано до 34 знаков. */
  private static crumb(title: string): string {
    return ProgramTitle.fit(ProgramTitle.clean(title), MAX_CRUMB_LENGTH);
  }

  /** Тело шага: текст как есть, код с языком, файл — только именем. */
  private static body(step: StepView): StepBody {
    switch (step.kind) {
      case 'text':
        return { kind: 'text', text: step.content ?? '' };
      case 'code':
        return {
          kind: 'code',
          code: step.code,
          ...(step.language === undefined ? {} : { language: step.language }),
        };
      case 'file':
        return { kind: 'file', fileName: step.file.name };
    }
  }

  /** Вход действий занятия: запись студента из данных шага, поток из адреса. */
  private static sessionInput({
    params,
    data,
  }: {
    readonly params: { readonly streamId: string };
    readonly data: StepData;
  }): { readonly studentId: string; readonly streamId: string } {
    return {
      studentId: CardGuard.required(
        ProgramStepScreenCode.card(data).completion?.studentId,
        'programStep',
        'записи студента',
      ),
      streamId: params.streamId,
    };
  }

  private static card(data: StepData): StepCard {
    return CardGuard.required(data.step, 'programStep', 'уровня программы');
  }
}
