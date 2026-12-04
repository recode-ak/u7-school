import { CardGuard, CountedNoun, Visible } from '@u7-scl/fe-app';
import {
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  StreamProgramScreenDef,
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
import { type ProgramSnapshotLesson, ProgramSource } from './program-source';
import { ProgramTitle } from './program-title';
import type { ProgramTree } from './program-tree';

type Project = typeof ProgramProjectScreenDef;
type ProjectData = DataOf<Project>;
type ProjectCard = NonNullable<ProjectData['project']>;
type LessonRow = ProjectCard['lessons'][number];

/**
 * Код карточки проекта (D-72): уроки проекта и листание проектов модуля.
 * Аудитория — как на корне программы (DOM-18): ментору и гостю строки идут с
 * числом шагов, студенту — со статусом дерева и пройденными шагами из общего
 * числа. Проекта нет в снимке потока или в дереве студента — данных карточки
 * нет, остаётся ход в программу модуля: адрес пришёл от контента до правки.
 * Живой записи — ещё «К текущему шагу» из дерева (шаг может быть в другом
 * проекте).
 *
 * @see ./program-project.scode.test.ts
 */
export class ProgramProjectScreenCode extends ScreenCode<
  Project,
  LearningSubject
> {
  override readonly actions: Partial<ActionSteps<Project, LearningSubject>> = {
    openLesson: {
      done: ({ params, input }) =>
        ProgramLessonScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: input.lessonId,
        }),
    },
    toCurrent: {
      done: ({ params, data }) => {
        const current = CardGuard.required(
          data.currentStep,
          'programProject',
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
        ProgramProjectScreenDef.at({
          streamId: params.streamId,
          projectId: CardGuard.neighbor(
            ProgramProjectScreenCode.card(data).place.prevId,
            'programProject',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProgramProjectScreenDef.at({
          streamId: params.streamId,
          projectId: CardGuard.neighbor(
            ProgramProjectScreenCode.card(data).place.nextId,
            'programProject',
          ),
        }),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Project, LearningSubject>
  > = {
    openLesson: ({ data }) => Visible.when(data.project !== undefined),
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
    prev: ({ data }) => Visible.when(data.project?.place.prevId !== undefined),
    next: ({ data }) => Visible.when(data.project?.place.nextId !== undefined),
    toProgram: ({ data }) => Visible.when(data.project === undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Project, LearningSubject>): Promise<
    Result<ProjectData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const currentStep = source.value.currentStep();
    const at = source.value.project(params.projectId);
    if (at === undefined) {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    const tree =
      source.value.audience === 'student'
        ? CardGuard.required(
            source.value.tree,
            'programProject',
            'уровня программы',
          )
        : undefined;
    if (tree !== undefined && tree.project(params.projectId) === undefined) {
      return ok(currentStep === undefined ? {} : { currentStep });
    }
    return ok({
      project: {
        crumbs: [],
        title: ProgramTitle.clean(at.project.projectTitle),
        place: at.place,
        lessons: ProgramProjectScreenCode.lessons(
          params.projectId,
          at.project.lessons,
          tree,
          source.value,
        ),
      },
      ...(currentStep === undefined ? {} : { currentStep }),
    });
  }

  /** Строки уроков: число шагов у ментора и гостя, прогресс у студента. */
  private static lessons(
    projectId: string,
    lessons: readonly ProgramSnapshotLesson[],
    tree: ProgramTree | undefined,
    source: ProgramSource,
  ): LessonRow[] {
    return lessons.map((lesson, index) => {
      const title = ProgramTitle.clean(lesson.lessonTitle);
      if (tree === undefined) {
        return {
          lessonId: lesson.lessonId,
          title,
          label: ProgramTitle.numbered(index + 1, lesson.lessonTitle),
          meta: `(${CountedNoun.STEPS.text(lesson.stepIds.length)})`,
        };
      }
      const node = tree.lesson(projectId, lesson.lessonId);
      if (node === undefined) {
        return {
          lessonId: lesson.lessonId,
          title,
          label: ProgramTitle.numbered(index + 1, lesson.lessonTitle),
        };
      }
      return {
        lessonId: lesson.lessonId,
        title,
        label: ProgramTitle.numbered(
          index + 1,
          lesson.lessonTitle,
          ` (${node.completedSteps}/${node.totalSteps})`,
        ),
        status: node.status,
        ...(source.stopped(node.status) ? { stopped: true } : {}),
      };
    });
  }

  private static card(data: ProjectData): ProjectCard {
    return CardGuard.required(
      data.project,
      'programProject',
      'уровня программы',
    );
  }
}
