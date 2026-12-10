import {
  type CourseView,
  ListCoursesUcDef,
  ListModulesUcDef,
  type ModuleSummary,
} from '@u7-scl/domain/course/contract';
import {
  ListStreamsUcDef,
  type StreamView,
} from '@u7-scl/domain/stream/contract';
import { PageWindow, Visible } from '@u7-scl/fe-app';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  ProfileStudyScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { ProfileAchievements } from './profile-achievements';
import { ProfileWindows } from './profile-windows';

type Screen = typeof ProfileAuthoringScreenDef;
type Item = NonNullable<DataOf<Screen>['item']>;

/**
 * Код окна «Авторство»: курсы автора (без статуса: домен отдаёт
 * опубликованные) и его опубликованные модули, без `limit` — модули режутся
 * до отбора видимых. Окно и есть эти данные, поэтому отказ любого чтения —
 * отказ экрана. Потоки платформы декоративны: из них — число потоков по
 * модулям курса или по модулю; отказ — строки потоков нет. Карточка —
 * работа номер `page`: сначала курсы, затем модули, за концом — последняя.
 *
 * @see ./profile-authoring.scode.test.ts
 */
export class ProfileAuthoringScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: {
      done: ({ params, data }) =>
        ProfileAuthoringScreenDef.at({
          userId: params.userId,
          page: data.index - 1,
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProfileAuthoringScreenDef.at({
          userId: params.userId,
          page: data.index + 1,
        }),
    },
    study: {
      done: ({ params }) =>
        ProfileStudyScreenDef.at({ userId: params.userId, page: 0 }),
    },
    mentoring: {
      done: ({ params }) =>
        ProfileMentoringScreenDef.at({ userId: params.userId, page: 0 }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    prev: ({ data }) => Visible.when(PageWindow.hasPrev(data.index)),
    next: ({ data }) =>
      Visible.when(PageWindow.hasNext(data.index, data.courses + data.modules)),
    ...ProfileWindows.switches('author'),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const authorId = params.userId;
    const [courses, modules, streams, others] = await Promise.all([
      read(ListCoursesUcDef, { authorId }),
      read(ListModulesUcDef, { authorId, status: 'published' }),
      read(ListStreamsUcDef, {}),
      ProfileAchievements.load(read, authorId, 'author'),
    ]);
    if (!courses.ok) return courses;
    if (!modules.ok) return modules;

    const onModules = streams.ok ? streams.value : undefined;
    const items = [
      ...courses.value.map((course) =>
        ProfileAuthoringScreenCode.courseOf(course, onModules),
      ),
      ...modules.value.map((module) =>
        ProfileAuthoringScreenCode.moduleOf(module, onModules),
      ),
    ];
    const {
      rows: [item],
      page: index,
    } = PageWindow.of(items, params.page, 1);
    return ok({
      ...(others.kinds.length === 0 ? {} : { otherAchievements: others.kinds }),
      ...(item === undefined ? {} : { item }),
      index,
      courses: courses.value.length,
      modules: modules.value.length,
    });
  }

  /** Курс: модулей в программе и потоков по ним, если потоки прочитаны. */
  private static courseOf(
    course: CourseView,
    streams: readonly StreamView[] | undefined,
  ): Item {
    return {
      kind: 'course',
      title: course.title,
      modules: course.moduleIds.length,
      ...(streams === undefined
        ? {}
        : {
            streams: streams.filter((stream) =>
              course.moduleIds.includes(stream.moduleId),
            ).length,
          }),
    };
  }

  /** Модуль: потоков по нему, если потоки прочитаны. */
  private static moduleOf(
    module: ModuleSummary,
    streams: readonly StreamView[] | undefined,
  ): Item {
    return {
      kind: 'module',
      title: module.title,
      ...(streams === undefined
        ? {}
        : {
            streams: streams.filter((stream) => stream.moduleId === module.uuid)
              .length,
          }),
    };
  }
}
