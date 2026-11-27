import {
  type CourseView,
  GetCourseUcDef,
  ListCoursesUcDef,
} from '@u7-scl/domain/course/contract';
import { ListUserWishesUcDef } from '@u7-scl/domain/wish/contract';
import {
  CourseCardScreenDef,
  type CourseChildRowData,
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
import { CatalogTitle } from '../shared/catalog-title';
import { CourseProgram } from '../shared/course-program';
import type { CoursesSubject } from '../shared/courses-subject';
import { ModuleRows } from '../shared/module-rows';
import { PublishedCatalog } from '../shared/published-catalog';
import { TargetWish } from '../shared/target-wish';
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
    myWish: ({ data }) => Visible.when(data.course?.canWant === false),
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
    const catalog = PublishedCatalog.of(listed.value);
    const found = await CourseCardScreenCode.course(
      params.courseId,
      catalog,
      read,
    );
    if (!found.ok) return found;
    const course = found.value;
    if (course === undefined) return ok({});
    const wishes = await read(ListUserWishesUcDef, {});
    if (!wishes.ok) return wishes;
    const subject = context.subject;
    if (subject === undefined) throw new Error('courseCard без субъекта');
    const program = CourseProgram.of(course);
    const wish = TargetWish.of(wishes.value, subject.uuid, {
      kind: 'course',
      courseId: course.uuid,
    });
    const stageTitle = program.stageTitle;
    return ok({
      course: {
        courseId: course.uuid,
        title: program.title,
        ...catalog.place(course.uuid),
        children: program.showsStages ? 'stages' : 'modules',
        ...(stageTitle === undefined ? {} : { stageTitle }),
        childRows: program.showsStages
          ? program.stageRows
          : await ModuleRows.of(program.ownModuleIds, read),
        canWant: wish.canWant,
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
    catalog: PublishedCatalog,
    read: ReadPort<Card>,
  ): Promise<Result<CourseView | undefined, DomainError>> {
    if (courseId === undefined) return ok(catalog.first);
    const listedCourse = catalog.course(courseId);
    if (listedCourse !== undefined) return ok(listedCourse);
    const read1 = await read(GetCourseUcDef, { courseId });
    return read1.ok ? ok(read1.value) : read1;
  }

  private static stageChoices(rows: readonly CourseChildRowData[]): Choice[] {
    const choices: Choice[] = [];
    rows.forEach((row, index) => {
      if ('stage' in row) {
        choices.push({
          value: row.stage,
          label: CatalogTitle.numbered(index + 1, row.title),
        });
      }
    });
    return choices;
  }

  private static moduleChoices(rows: readonly CourseChildRowData[]): Choice[] {
    const choices: Choice[] = [];
    rows.forEach((row) => {
      if ('moduleId' in row) {
        choices.push({
          value: row.moduleId,
          label: CatalogTitle.numbered(row.number, row.title),
        });
      }
    });
    return choices;
  }
}
