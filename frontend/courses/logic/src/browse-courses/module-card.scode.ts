import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { ModuleCardScreenDef, ProjectCardScreenDef } from '@u7-scl/ui';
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

type Module = typeof ModuleCardScreenDef;
type ModuleData = DataOf<Module>;

/**
 * Код карточки модуля: проекты модуля и листание модулей области — этапа,
 * где модуль есть, или всей программы курса. Модуля нет в программе или
 * отказ его чтения — данных карточки нет: адрес пришёл от контента до
 * правки.
 */
export class ModuleCardScreenCode extends ScreenCode<Module, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Module, CoursesSubject>> = {
    openProject: {
      done: ({ params, input }) =>
        ProjectCardScreenDef.at({
          courseId: params.courseId,
          moduleId: params.moduleId,
          projectId: input.projectId,
        }),
    },
    prev: {
      done: ({ params, data }) =>
        ModuleCardScreenDef.at({
          courseId: params.courseId,
          moduleId: CardGuard.neighbor(
            ModuleCardScreenCode.card(data).prevId,
            'moduleCard',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ModuleCardScreenDef.at({
          courseId: params.courseId,
          moduleId: CardGuard.neighbor(
            ModuleCardScreenCode.card(data).nextId,
            'moduleCard',
          ),
        }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Module, CoursesSubject>
  > = {
    openProject: ({ data }) => Visible.when(data.module !== undefined),
    prev: ({ data }) => Visible.when(data.module?.prevId !== undefined),
    next: ({ data }) => Visible.when(data.module?.nextId !== undefined),
  };

  override async load({
    params,
    read,
  }: LoadContext<Module, CoursesSubject>): Promise<
    Result<ModuleData, DomainError>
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
    const place = program.modulePlace(params.moduleId);
    if (place === undefined) return ok({});
    return ok({
      module: {
        crumbs: program.crumbsToModule(params.moduleId),
        title: module.value.title,
        ...place,
        projects: ModuleSnapshot.of(snapshot.value).projectRows,
      },
    });
  }

  override choices(name: string, data: ModuleData): FieldChoices {
    if (name !== 'openProject') return {};
    const rows = data.module?.projects ?? [];
    const choices: Choice[] = rows.map((row, index) => ({
      value: row.projectId,
      label: ChildButtonTitle.numbered(index, row.title),
    }));
    return { projectId: choices };
  }

  private static card(data: ModuleData): NonNullable<ModuleData['module']> {
    return CardGuard.card(data.module, 'moduleCard');
  }
}
