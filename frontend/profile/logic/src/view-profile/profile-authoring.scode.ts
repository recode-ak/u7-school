import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  AUTHORING_TITLES_SHOWN,
  type ProfileAuthoringScreenDef,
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

/**
 * Код окна «Авторство»: курсы автора (без статуса: домен отдаёт
 * опубликованные) и его опубликованные модули, без `limit` — модули режутся
 * до отбора видимых. Окно и есть эти данные, поэтому отказ любого чтения —
 * отказ экрана. В данных только названия (до десяти) и общее число.
 *
 * @see ./profile-authoring.scode.test.ts
 */
export class ProfileAuthoringScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    study: {
      done: ({ params }) => ProfileStudyScreenDef.at({ userId: params.userId }),
    },
    mentoring: {
      done: ({ params }) =>
        ProfileMentoringScreenDef.at({ userId: params.userId }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> =
    ProfileWindows.switches('author');

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const authorId = params.userId;
    const [courses, modules, others] = await Promise.all([
      read(ListCoursesUcDef, { authorId }),
      read(ListModulesUcDef, { authorId, status: 'published' }),
      ProfileAchievements.load(read, authorId, 'author'),
    ]);
    if (!courses.ok) return courses;
    if (!modules.ok) return modules;
    return ok({
      ...(others.kinds.length === 0 ? {} : { otherAchievements: others.kinds }),
      courses: ProfileAuthoringScreenCode.listOf(courses.value),
      modules: ProfileAuthoringScreenCode.listOf(modules.value),
    });
  }

  /** Первые названия и общее число. */
  private static listOf(items: readonly { readonly title: string }[]) {
    return {
      titles: items.slice(0, AUTHORING_TITLES_SHOWN).map((item) => item.title),
      total: items.length,
    };
  }
}
