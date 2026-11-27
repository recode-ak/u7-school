import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { ModuleCardScreenDef, StageCardScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type Choice,
  type DataOf,
  type FieldChoices,
  type LoadContext,
  type ReadPort,
  ScreenCode,
} from 'dmg-ui';
import type { ModuleRowData } from '../shared/catalog.types';
import { ChildButtonTitle } from '../shared/child-button-title';
import { CourseProgram } from '../shared/course-program';
import type { CoursesSubject } from '../shared/target-wish.types';
import { Visible } from '../shared/visible';

type Stage = typeof StageCardScreenDef;
type StageData = DataOf<Stage>;

/**
 * Код карточки этапа: модули этапа и листание этапов. Этап адресуется
 * номером, поэтому соседи — `position.index ± 1`, а не id. Номера вне
 * программы — данных карточки нет: адрес пришёл от контента до правки.
 */
export class StageCardScreenCode extends ScreenCode<Stage, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Stage, CoursesSubject>> = {
    openModule: {
      done: ({ params, input }) =>
        ModuleCardScreenDef.at({
          courseId: params.courseId,
          moduleId: input.moduleId,
        }),
    },
    prev: {
      done: ({ params }) =>
        StageCardScreenDef.at({
          courseId: params.courseId,
          stage: params.stage - 1,
        }),
    },
    next: {
      done: ({ params }) =>
        StageCardScreenDef.at({
          courseId: params.courseId,
          stage: params.stage + 1,
        }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Stage, CoursesSubject>
  > = {
    openModule: ({ data }) => Visible.when(data.stage !== undefined),
    prev: ({ data }) => Visible.when((data.stage?.position.index ?? 0) > 0),
    next: ({ data }) =>
      Visible.when(
        (data.stage?.position.index ?? 0) <
          (data.stage?.position.total ?? 0) - 1,
      ),
  };

  override async load({
    params,
    read,
  }: LoadContext<Stage, CoursesSubject>): Promise<
    Result<StageData, DomainError>
  > {
    const course = await read(GetCourseUcDef, { courseId: params.courseId });
    if (!course.ok) return course;
    const program = CourseProgram.of(course.value);
    const at = program.stage(params.stage);
    if (at === undefined) return ok({});
    return ok({
      stage: {
        crumbs: program.crumbsToStage,
        title: at.stage.title,
        position: at.position,
        modules: await StageCardScreenCode.moduleRows(at.stage.moduleIds, read),
      },
    });
  }

  override choices(name: string, data: StageData): FieldChoices {
    if (name !== 'openModule') return {};
    const rows = data.stage?.modules ?? [];
    const choices: Choice[] = rows.map((row, index) => ({
      value: row.moduleId,
      label: ChildButtonTitle.numbered(index, row.title),
    }));
    return { moduleId: choices };
  }

  /** Строки модулей: название и число проектов; отказ чтения модуля — без строки. */
  private static async moduleRows(
    moduleIds: readonly string[],
    read: ReadPort<Stage>,
  ): Promise<ModuleRowData[]> {
    const rows: ModuleRowData[] = [];
    for (const moduleId of moduleIds) {
      const module = await read(GetModuleUcDef, { moduleId });
      if (!module.ok) continue;
      const snapshot = await read(GetModuleSnapshotUcDef, { moduleId });
      if (!snapshot.ok) continue;
      rows.push({
        title: module.value.title,
        childCount: snapshot.value.length,
        moduleId,
      });
    }
    return rows;
  }
}
