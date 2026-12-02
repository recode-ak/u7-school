import type { ReadonlyAr } from 'dmg-core';
import { type SchoolRole, UserAr, type UserView } from './user/user.ar';
import { stored } from './user/user.fixture';

/**
 * Субъект `UserAr` для тестов вне модуля `user`: права Policy спрашиваются у
 * агрегата (`isSchoolMentor()`/`isAdmin()`/`uuid`), а не у поля `roles`.
 * Поля записи — дефолты `stored()`, `uuid` и роли задаёт вызывающий; второй
 * аргумент — роли школы из списка сборки (`SchoolRoster`). Импорт `…/testing`
 * разрешён только тестовому коду (TST-07).
 */
export function userSubject(
  init: { uuid: string; roles: UserView['roles'] } & Partial<UserView>,
  schoolRoles: readonly SchoolRole[] = [],
): ReadonlyAr<UserAr> {
  return UserAr.restore(stored(init), schoolRoles);
}

/** Миры u7-bot: запись пользователя на диске (`users.json`) и её роли. */
export type { UserRole, UserState } from './user/user.state';
