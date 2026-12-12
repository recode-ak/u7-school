import { GetCourseUcDef } from '@o-scl/domain/course/contract';
import {
  GetQuestionnairesByUserUcDef,
  GetRespondentViewUcDef,
} from '@o-scl/domain/questionnaire/contract';
import { ListUserWishesUcDef } from '@o-scl/domain/wish/contract';
import { QuestionnaireProgress } from '@o-scl/fe-app';
import { CourseWishScreenDef, QuestionnaireScreenDef } from '@o-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { CoursesSubject } from '../shared/courses-subject';
import { TargetWish } from '../shared/target-wish';

type Wish = typeof CourseWishScreenDef;

/**
 * Код желания курса: состояние — по активному желанию субъекта на курс.
 * Действия пишут и перечитывают тот же экран; гонки «желание уже есть» и
 * «желания уже нет» перехвачены — экран покажет актуальное состояние.
 * Отказ чтения курса или желаний закрывает экран: без них он бессмыслен;
 * отказ чтения анкет прячет только «Продолжить анкету», отказ чтения
 * прогресса анкеты — только число оставшихся вопросов.
 */
export class CourseWishScreenCode extends ScreenCode<Wish, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Wish, CoursesSubject>> = {
    want: {
      command: ({ params }) => ({ courseId: params.courseId }),
      done: ({ params }, output) =>
        output.questionnaireId === undefined
          ? CourseWishScreenDef.at(params)
          : QuestionnaireScreenDef.at({
              questionnaireId: output.questionnaireId,
              intro: true,
            }),
      caught: ({ params }) => CourseWishScreenDef.at(params),
    },
    questionnaire: {
      done: ({ data }) => {
        if (data.questionnaireId === undefined) {
          throw new Error('courseWish: «Продолжить анкету» без анкеты');
        }
        return QuestionnaireScreenDef.at({
          questionnaireId: data.questionnaireId,
        });
      },
    },
    cancel: {
      command: ({ params }) => ({ kind: 'course', courseId: params.courseId }),
      done: ({ params }) => CourseWishScreenDef.at(params),
      caught: ({ params }) => CourseWishScreenDef.at(params),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Wish, CoursesSubject>
  > = {
    want: TargetWish.want,
    questionnaire: ({ data }) =>
      data.canResume && data.questionnaireId !== undefined
        ? Availability.yes()
        : Availability.hidden(),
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
    const userId = context.subject.uuid;
    const wish = TargetWish.of(wishes.value, userId, {
      kind: 'course',
      courseId: params.courseId,
    });
    const questionnaireId = wish.canResume
      ? await CourseWishScreenCode.openQuestionnaire(
          read,
          userId,
          params.courseId,
        )
      : undefined;
    const remaining =
      questionnaireId === undefined
        ? undefined
        : await CourseWishScreenCode.remaining(read, questionnaireId);
    return ok({
      title: course.value.title,
      ...wish,
      ...(questionnaireId === undefined ? {} : { questionnaireId }),
      ...(remaining === undefined ? {} : { remaining }),
    });
  }

  /** Сколько вопросов анкеты осталось; отказ чтения или анкета не в работе — `undefined`. */
  private static async remaining(
    read: LoadContext<Wish, CoursesSubject>['read'],
    questionnaireId: string,
  ): Promise<number | undefined> {
    const view = await read(GetRespondentViewUcDef, { questionnaireId });
    if (!view.ok) return undefined;
    const { status, question } = view.value;
    return status === 'in_progress' && question !== undefined
      ? QuestionnaireProgress.remaining(question)
      : undefined;
  }

  /** Id открытой анкеты желания; отказ чтения — `undefined`: экран остаётся, продолжать нечем. */
  private static async openQuestionnaire(
    read: LoadContext<Wish, CoursesSubject>['read'],
    userId: string,
    courseId: string,
  ): Promise<string | undefined> {
    const found = await read(GetQuestionnairesByUserUcDef, {
      userId,
      courseId,
      kind: 'standard',
      status: 'in_progress',
    });
    return found.ok ? found.value[0]?.uuid : undefined;
  }
}
