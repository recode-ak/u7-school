import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  AUTHORING_TITLES_SHOWN,
  type ProfileAuthoringScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, type LoadContext, ScreenCode } from 'dmg-ui';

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
  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const authorId = params.userId;
    const [courses, modules] = await Promise.all([
      read(ListCoursesUcDef, { authorId }),
      read(ListModulesUcDef, { authorId, status: 'published' }),
    ]);
    if (!courses.ok) return courses;
    if (!modules.ok) return modules;
    return ok({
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
