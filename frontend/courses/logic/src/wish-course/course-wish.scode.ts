import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { ListUserWishesUcDef } from '@u7-scl/domain/wish/contract';
import { CourseWishScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { TargetWish } from '../shared/target-wish';
import type { CoursesSubject } from '../shared/target-wish.types';

type Wish = typeof CourseWishScreenDef;

/**
 * Код желания курса: состояние — по активному желанию субъекта на курс.
 * Действия пишут и перечитывают тот же экран; гонки «желание уже есть» и
 * «желания уже нет» перехвачены — экран покажет актуальное состояние.
 * Отказ любого чтения закрывает экран: без курса и состояния он бессмыслен.
 */
export class CourseWishScreenCode extends ScreenCode<Wish, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Wish, CoursesSubject>> = {
    want: {
      command: ({ params }) => ({ courseId: params.courseId }),
      done: ({ params }) => CourseWishScreenDef.at(params),
      caught: ({ params }) => CourseWishScreenDef.at(params),
    },
    questionnaire: {
      done: ({ params }) =>
        CourseWishScreenDef.exits.questionnaire.with({
          courseId: params.courseId,
        }),
    },
    cancel: {
      command: ({ params }) => ({ kind: 'course', courseId: params.courseId }),
      done: ({ params }) => CourseWishScreenDef.at(params),
      caught: ({ params }) => CourseWishScreenDef.at(params),
    },
    mainMenu: { done: () => CourseWishScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Wish, CoursesSubject>
  > = {
    want: TargetWish.want,
    questionnaire: ({ data }) =>
      data.canResume ? Availability.yes() : Availability.hidden(),
    cancel: TargetWish.cancel,
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Wish, CoursesSubject>): Promise<
    Result<DataOf<Wish>, DomainError>
  > {
    if (context.subject === undefined) {
      throw new Error('courseWish без субъекта');
    }
    const course = await read(GetCourseUcDef, { courseId: params.courseId });
    if (!course.ok) return course;
    const wishes = await read(ListUserWishesUcDef, {});
    if (!wishes.ok) return wishes;
    return ok({
      title: course.value.title,
      ...TargetWish.of(wishes.value, context.subject.uuid, {
        kind: 'course',
        courseId: params.courseId,
      }),
    });
  }
}
