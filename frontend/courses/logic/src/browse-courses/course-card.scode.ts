import {
  type CourseView,
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
  ListCoursesUcDef,
} from '@u7-scl/domain/course/contract';
import { ListUserWishesUcDef } from '@u7-scl/domain/wish/contract';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleCardScreenDef,
  StageCardScreenDef,
} from '@u7-scl/ui';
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
import { CardGuard } from '../shared/card-guard';
import type {
  CourseChildRowData,
  ModuleRowData,
} from '../shared/catalog.types';
import { ChildButtonTitle } from '../shared/child-button-title';
import { CourseProgram } from '../shared/course-program';
import { TargetWish } from '../shared/target-wish';
import type { CoursesSubject } from '../shared/target-wish.types';
import { Visible } from '../shared/visible';

type Card = typeof CourseCardScreenDef;
type CardData = DataOf<Card>;

/**
 * Код карточки курса: этапы курса или модули программы, листание курсов,
 * желание пройти. Курса нет в каталоге — данных карточки нет; отказ чтения
 * закрывает экран.
 */
export class CourseCardScreenCode extends ScreenCode<Card, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Card, CoursesSubject>> = {
    openStage: {
      done: ({ data, input }) =>
        StageCardScreenDef.at({
          courseId: CourseCardScreenCode.card(data).courseId,
          stage: input.stage,
        }),
    },
    openModule: {
      done: ({ data, input }) =>
        ModuleCardScreenDef.at({
          courseId: CourseCardScreenCode.card(data).courseId,
          moduleId: input.moduleId,
        }),
    },
    prev: {
      done: ({ data }) =>
        CourseCardScreenDef.at({
          courseId: CardGuard.neighbor(
            CourseCardScreenCode.card(data).prevId,
            'courseCard',
          ),
        }),
    },
    next: {
      done: ({ data }) =>
        CourseCardScreenDef.at({
          courseId: CardGuard.neighbor(
            CourseCardScreenCode.card(data).nextId,
            'courseCard',
          ),
        }),
    },
    want: {
      command: ({ data }) => ({
        courseId: CourseCardScreenCode.card(data).courseId,
      }),
      done: ({ data }) =>
        CourseWishScreenDef.at({
          courseId: CourseCardScreenCode.card(data).courseId,
        }),
      caught: ({ data }) =>
        CourseWishScreenDef.at({
          courseId: CourseCardScreenCode.card(data).courseId,
        }),
    },
    myWish: {
      done: ({ data }) =>
        CourseWishScreenDef.at({
          courseId: CourseCardScreenCode.card(data).courseId,
        }),
    },
    mainMenu: { done: () => CourseCardScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Card, CoursesSubject>
  > = {
    openStage: ({ data }) => Visible.when(data.course?.children === 'stages'),
    openModule: ({ data }) => Visible.when(data.course?.children === 'modules'),
    prev: ({ data }) => Visible.when(data.course?.prevId !== undefined),
    next: ({ data }) => Visible.when(data.course?.nextId !== undefined),
    want: ({ data }) => Visible.when(data.course?.canWant === true),
    myWish: ({ data }) => Visible.when(data.course?.hasWish === true),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Card, CoursesSubject>): Promise<
    Result<CardData, DomainError>
  > {
    const listed = await read(ListCoursesUcDef, {});
    if (!listed.ok) return listed;
    const found = await CourseCardScreenCode.course(
      params.courseId,
      listed.value,
      read,
    );
    if (!found.ok) return found;
    const course = found.value;
    if (course === undefined) return ok({});
    const wishes = await read(ListUserWishesUcDef, {});
    if (!wishes.ok) return wishes;
    const subject = context.subject;
    if (subject === undefined) throw new Error('courseCard без субъекта');
    const program = CourseProgram.of(course, listed.value);
    const wish = TargetWish.of(wishes.value, subject.uuid, {
      kind: 'course',
      courseId: course.uuid,
    });
    const wishFields = { canWant: wish.canWant, hasWish: wish.wish !== 'none' };
    const stageTitle = program.stageTitle;
    return ok({
      course: {
        courseId: course.uuid,
        title: program.title,
        ...program.place,
        children: program.showsStages ? 'stages' : 'modules',
        ...(stageTitle === undefined ? {} : { stageTitle }),
        childRows: program.showsStages
          ? program.stageRows
          : await CourseCardScreenCode.moduleRows(program.ownModuleIds, read),
        ...wishFields,
      },
    });
  }

  override choices(name: string, data: CardData): FieldChoices {
    const rows = data.course?.childRows ?? [];
    if (name === 'openStage') {
      return { stage: CourseCardScreenCode.stageChoices(rows) };
    }
    if (name === 'openModule') {
      return { moduleId: CourseCardScreenCode.moduleChoices(rows) };
    }
    return {};
  }

  /** Карточка курса для шагов действий: доступные действия приходят с ней. */
  private static card(data: CardData): NonNullable<CardData['course']> {
    return CardGuard.card(data.course, 'courseCard');
  }

  /** Курс адреса; без `courseId` — первый опубликованный, вне списка — `getCourse`. */
  private static async course(
    courseId: string | undefined,
    listed: readonly CourseView[],
    read: ReadPort<Card>,
  ): Promise<Result<CourseView | undefined, DomainError>> {
    if (courseId === undefined) return ok(listed[0]);
    const inList = listed.find((item) => item.uuid === courseId);
    if (inList !== undefined) return ok(inList);
    const read1 = await read(GetCourseUcDef, { courseId });
    return read1.ok ? ok(read1.value) : read1;
  }

  /** Строки модулей: название и число проектов; отказ чтения модуля — без строки. */
  private static async moduleRows(
    moduleIds: readonly string[],
    read: ReadPort<Card>,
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

  private static stageChoices(rows: readonly CourseChildRowData[]): Choice[] {
    const choices: Choice[] = [];
    rows.forEach((row, index) => {
      if ('stage' in row) {
        choices.push({
          value: row.stage,
          label: ChildButtonTitle.numbered(index, row.title),
        });
      }
    });
    return choices;
  }

  private static moduleChoices(rows: readonly CourseChildRowData[]): Choice[] {
    const choices: Choice[] = [];
    rows.forEach((row, index) => {
      if ('moduleId' in row) {
        choices.push({
          value: row.moduleId,
          label: ChildButtonTitle.numbered(index, row.title),
        });
      }
    });
    return choices;
  }
}
