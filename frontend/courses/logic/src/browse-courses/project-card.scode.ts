import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { LessonCardScreenDef, ProjectCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type Choice,
  type DataOf,
  type FieldChoices,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { CardGuard } from '../shared/card-guard';
import { ChildButtonTitle } from '../shared/child-button-title';
import { CourseProgram } from '../shared/course-program';
import { ModuleSnapshot } from '../shared/module-snapshot';
import type { CoursesSubject } from '../shared/target-wish.types';
import { Visible } from '../shared/visible';

type Project = typeof ProjectCardScreenDef;
type ProjectData = DataOf<Project>;
type ProjectCard = NonNullable<ProjectData['project']>;

/**
 * Код карточки проекта: уроки проекта и листание проектов модуля. Данные —
 * из снимка модуля; проекта нет в снимке — данных карточки нет: адрес
 * пришёл от контента до правки.
 */
export class ProjectCardScreenCode extends ScreenCode<Project, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Project, CoursesSubject>> = {
    openLesson: {
      done: ({ params, input }) =>
        LessonCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: params.projectId,
          lessonId: input.lessonId,
        }),
    },
    prev: {
      done: ({ params, data }) =>
        ProjectCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: CardGuard.neighbor(
            ProjectCardScreenCode.card(data).prevId,
            'projectCard',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProjectCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: CardGuard.neighbor(
            ProjectCardScreenCode.card(data).nextId,
            'projectCard',
          ),
        }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Project, CoursesSubject>
  > = {
    openLesson: ({ data }) => Visible.when(data.project !== undefined),
    prev: ({ data }) => Visible.when(data.project?.prevId !== undefined),
    next: ({ data }) => Visible.when(data.project?.nextId !== undefined),
  };

  override async load({
    params,
    read,
  }: LoadContext<Project, CoursesSubject>): Promise<
    Result<ProjectData, DomainError>
  > {
    const course = await read(GetCourseUcDef, { courseId: params.courseId });
    if (!course.ok) return course;
    const module = await read(GetModuleUcDef, { moduleId: params.moduleId });
    if (!module.ok) return module;
    const snapshot = await read(GetModuleSnapshotUcDef, {
      moduleId: params.moduleId,
    });
    if (!snapshot.ok) return snapshot;
    const program = CourseProgram.of(course.value);
    const view = ModuleSnapshot.of(snapshot.value);
    const at = view.project(params.projectId);
    if (at === undefined) return ok({});
    return ok({
      project: {
        crumbs: [
          ...program.crumbsToModule(params.moduleId),
          { level: 'module', title: module.value.title },
        ],
        title: at.project.projectTitle,
        ...at.place,
        lessons: view.lessonsOf(at.project),
      },
    });
  }

  override choices(name: string, data: ProjectData): FieldChoices {
    if (name !== 'openLesson') return {};
    const rows = data.project?.lessons ?? [];
    const choices: Choice[] = rows.map((row, index) => ({
      value: row.lessonId,
      label: ChildButtonTitle.numbered(index, row.title),
    }));
    return { lessonId: choices };
  }

  private static card(data: ProjectData): ProjectCard {
    return CardGuard.card(data.project, 'projectCard');
  }
}
