import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
  GetStepsByLessonsUcDef,
} from '@u7-scl/domain/course/contract';
import { LessonCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { CardGuard } from '../shared/card-guard';
import type { StepRowData } from '../shared/catalog.types';
import { CourseProgram } from '../shared/course-program';
import { ModuleSnapshot } from '../shared/module-snapshot';
import type { CoursesSubject } from '../shared/target-wish.types';
import { Visible } from '../shared/visible';

type Lesson = typeof LessonCardScreenDef;
type LessonData = DataOf<Lesson>;
type LessonCard = NonNullable<LessonData['lesson']>;

/**
 * Код карточки урока: шаги урока со значком статуса и листание уроков
 * проекта. Шаг кнопкой не открывается: внутрь шага не заходят. Шаги
 * читаются одним запросом на урок и только у найденного урока. Урока нет
 * в проекте — данных карточки нет: адрес пришёл от контента до правки.
 */
export class LessonCardScreenCode extends ScreenCode<Lesson, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Lesson, CoursesSubject>> = {
    prev: {
      done: ({ params, data }) =>
        LessonCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: params.projectId,
          lessonId: CardGuard.neighbor(
            LessonCardScreenCode.card(data).prevId,
            'lessonCard',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        LessonCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: params.projectId,
          lessonId: CardGuard.neighbor(
            LessonCardScreenCode.card(data).nextId,
            'lessonCard',
          ),
        }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Lesson, CoursesSubject>
  > = {
    prev: ({ data }) => Visible.when(data.lesson?.prevId !== undefined),
    next: ({ data }) => Visible.when(data.lesson?.nextId !== undefined),
  };

  override async load({
    params,
    read,
  }: LoadContext<Lesson, CoursesSubject>): Promise<
    Result<LessonData, DomainError>
  > {
    const course = await read(GetCourseUcDef, { courseId: params.courseId });
    if (!course.ok) return course;
    const module = await read(GetModuleUcDef, { moduleId: params.moduleId });
    if (!module.ok) return module;
    const snapshot = await read(GetModuleSnapshotUcDef, {
      moduleId: params.moduleId,
    });
    if (!snapshot.ok) return snapshot;
    const view = ModuleSnapshot.of(snapshot.value);
    const at = view.lesson(params.projectId, params.lessonId);
    if (at === undefined) return ok({});
    const steps = await read(GetStepsByLessonsUcDef, {
      lessonIds: [params.lessonId],
    });
    if (!steps.ok) return steps;
    const program = CourseProgram.of(course.value);
    const rows: StepRowData[] = (steps.value[params.lessonId] ?? []).map(
      (step) => ({ title: step.description, status: step.status }),
    );
    return ok({
      lesson: {
        crumbs: [
          ...program.crumbsToModule(params.moduleId),
          { level: 'module', title: module.value.title },
          { level: 'project', title: at.project.projectTitle },
        ],
        title: at.lesson.lessonTitle,
        ...at.place,
        steps: rows,
      },
    });
  }

  private static card(data: LessonData): LessonCard {
    return CardGuard.card(data.lesson, 'lessonCard');
  }
}
