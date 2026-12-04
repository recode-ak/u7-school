import { GetStreamLessonStepsUcDef } from '@u7-scl/domain/stream/contract';
import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  ProgramLessonScreenDef,
  ProgramStepScreenDef,
  StreamProgramScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  type ReadPort,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from './learning-subject';
import { ProgramSource } from './program-source';
import { ProgramTitle } from './program-title';
import type { ProgramTree } from './program-tree';

type Lesson = typeof ProgramLessonScreenDef;
type LessonData = DataOf<Lesson>;
type LessonCard = NonNullable<LessonData['lesson']>;
type StepRow = LessonCard['steps'][number];
type OpenStepRow = LessonCard['openSteps'][number];

/** Шаги урока: строки списка и кнопки доступных шагов. */
type StepList = {
  readonly steps: StepRow[];
  readonly openSteps: OpenStepRow[];
};

/** Предел названия предка в крошках: длиннее — обрезано по слову. */
const MAX_CRUMB_LENGTH = 34;

/**
 * Код карточки урока: шаги урока списком и кнопками доступных шагов.
 * Заголовки шагов — из `getStreamLessonSteps`: он отвечает ментору и студенту,
 * гостю политика `canReadContent` отказывает, поэтому гость видит «Шаг N» и
 * чтения нет. Студенту кнопками идут только пройденный и текущий шаги: тело
 * закрытого шага не читается вовсе, статусы — из дерева прогресса (DOM-18).
 * Живой записи — ещё «К текущему шагу» из дерева (шаг может быть в другом
 * уроке или проекте).
 *
 * @see ./program-lesson.scode.test.ts
 */
export class ProgramLessonScreenCode extends ScreenCode<
  Lesson,
  LearningSubject
> {
  override readonly actions: Partial<ActionSteps<Lesson, LearningSubject>> = {
    openStep: {
      done: ({ params, input }) =>
        ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
          stepId: input.stepId,
        }),
    },
    toCurrent: {
      done: ({ params, data }) => {
        const current = CardGuard.required(
          data.currentStep,
          'programLesson',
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
    prev: {
      done: ({ params, data }) =>
        ProgramLessonScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: CardGuard.neighbor(
            ProgramLessonScreenCode.card(data).place.prevId,
            'programLesson',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProgramLessonScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: CardGuard.neighbor(
            ProgramLessonScreenCode.card(data).place.nextId,
            'programLesson',
          ),
        }),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Lesson, LearningSubject>
  > = {
    openStep: ({ data }) =>
      Visible.when((data.lesson?.openSteps.length ?? 0) > 0),
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
    prev: ({ data }) => Visible.when(data.lesson?.place.prevId !== undefined),
    next: ({ data }) => Visible.when(data.lesson?.place.nextId !== undefined),
    toProgram: ({ data }) => Visible.when(data.lesson === undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Lesson, LearningSubject>): Promise<
    Result<LessonData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const currentStep = source.value.currentStep();
    const at = source.value.lesson(params.projectId, params.lessonId);
    if (at === undefined) {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    const tree =
      source.value.audience === 'student'
        ? CardGuard.required(
            source.value.tree,
            'programLesson',
            'уровня программы',
          )
        : undefined;
    if (
      tree !== undefined &&
      tree.lesson(params.projectId, params.lessonId) === undefined
    ) {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    const list =
      source.value.audience === 'guest'
        ? ok(ProgramLessonScreenCode.anonymous(at.lesson.stepIds))
        : await ProgramLessonScreenCode.headings(
            params,
            read,
            tree,
            source.value,
          );
    if (!list.ok) return list;
    const lesson: LessonCard = {
      crumbs: [
        {
          level: 'project',
          title: ProgramTitle.fit(
            ProgramTitle.clean(at.project.projectTitle),
            MAX_CRUMB_LENGTH,
          ),
          position: at.projectPlace.position,
        },
      ],
      title: ProgramTitle.clean(at.lesson.lessonTitle),
      place: at.place,
      steps: list.value.steps,
      openSteps: list.value.openSteps,
    };
    return ok({
      lesson,
      ...(currentStep === undefined ? {} : { currentStep }),
    });
  }

  /** Шаги гостя: заголовков нет — «Шаг N», кнопок нет. */
  private static anonymous(stepIds: readonly string[]): StepList {
    return {
      steps: stepIds.map((stepId) => ({ stepId })),
      openSteps: [],
    };
  }

  /** Шаги ментора и студента: заголовки — из `getStreamLessonSteps`. */
  private static async headings(
    params: {
      readonly streamId: string;
      readonly projectId: string;
      readonly lessonId: string;
    },
    read: ReadPort<Lesson>,
    tree: ProgramTree | undefined,
    source: ProgramSource,
  ): Promise<Result<StepList, DomainError>> {
    const headings = await read(GetStreamLessonStepsUcDef, {
      streamId: params.streamId,
      lessonIds: [params.lessonId],
    });
    if (!headings.ok) return headings;
    const rows = (headings.value[params.lessonId] ?? []).map((step) => {
      const node = tree?.step(params.projectId, params.lessonId, step.uuid);
      return {
        stepId: step.uuid,
        title: ProgramTitle.clean(step.description),
        status: node?.status,
      };
    });
    const steps: StepRow[] = rows.map((row) => ({
      stepId: row.stepId,
      title: row.title,
      ...(row.status === undefined ? {} : { status: row.status }),
      ...(source.stopped(row.status) ? { stopped: true } : {}),
    }));
    const openSteps: OpenStepRow[] = rows.flatMap((row, index) =>
      ProgramLessonScreenCode.canOpen(row.status, tree === undefined)
        ? [
            {
              stepId: row.stepId,
              label: ProgramTitle.numbered(index + 1, row.title),
            },
          ]
        : [],
    );
    return ok({ steps, openSteps });
  }

  /** Шаг открывается кнопкой: ментору — все, студенту — только пройденный и текущий. */
  private static canOpen(status: StepRow['status'], mentor: boolean): boolean {
    return mentor || status === 'completed' || status === 'current';
  }

  private static card(data: LessonData): LessonCard {
    return CardGuard.required(data.lesson, 'programLesson', 'уровня программы');
  }
}
