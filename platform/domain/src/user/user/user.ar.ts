import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import type * as v from 'valibot';
import { UserErrors } from './user.errors';
import {
  COMMUNITY_ROLES,
  type UserCommunity,
  type UserRole,
  UserState,
} from './user.state';

/**
 * Def агрегата пользователя: жизненного цикла нет, событий нет (потребителей
 * нет, MAN-06).
 */
export const UserArDef = AggregateDef.define({
  name: 'user',
  label: 'Пользователь',
  description: 'Учётная запись пользователя школы: профиль и роли.',
  state: UserState,
  events: {},
  errors: UserErrors,
});

/**
 * Пользователь наружу: форма state — даты числами, `version` включена.
 * Отдельного вида нет, `view()` не переопределяется.
 */
export const UserView = UserState;

export type UserView = v.InferOutput<typeof UserView>;

/** Вход создания: поля state, которые задаёт вызывающий; роль — всегда гость. */
export type CreateUser = Omit<
  UserState,
  'roles' | 'createdAt' | 'updatedAt' | 'version'
>;

/** Роль человека в школе сборки: её задаёт список школы, запись её не хранит. */
export type SchoolRole = 'MENTOR' | 'ORGANIZER';

/**
 * Агрегат User — учётная запись и её роли.
 *
 * Новый пользователь — гость; роли добавляются и снимаются идемпотентно, без
 * роли пользователь не остаётся (возвращается `GUEST`).
 */
export class UserAr extends Aggregate<typeof UserArDef, UserView> {
  /** Выжимка ролей школы: транзитна, в state, `snapshot()` и запись не входит. */
  private readonly rolesInSchool: readonly SchoolRole[];

  private constructor(
    state: UserState,
    schoolRoles: readonly SchoolRole[] = [],
  ) {
    super(UserArDef, state);
    this.rolesInSchool = [...schoolRoles];
  }

  /** Новый гость: роль `GUEST`, имя и ник — без краевых пробелов, пустой ник не пишется. */
  static create(input: CreateUser, at: Timestamp): Result<UserAr, never> {
    const nick = input.nick?.trim();
    const state: UserState = {
      ...UserAr.newState(input.uuid, at),
      name: input.name.trim(),
      telegramId: input.telegramId,
      roles: ['GUEST'],
    };
    if (nick !== undefined && nick !== '') {
      state.nick = nick;
    }
    return ok(new UserAr(state));
  }

  /**
   * Восстановление из хранилища — запись разобрана `UserArDef.state`.
   * Роли школы задаёт сборка (`SchoolRoster`); без аргумента выжимка пуста.
   */
  static restore(
    snapshot: UserState,
    schoolRoles: readonly SchoolRole[] = [],
  ): UserAr {
    return new UserAr(snapshot, schoolRoles);
  }

  // ── Вопросы ──

  /** Есть ли у пользователя роль. */
  hasRole(role: UserRole): boolean {
    return this.state.roles.includes(role);
  }

  /** Администратор платформы. */
  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  /** Наставник. */
  isMentor(): boolean {
    return this.hasRole('MENTOR');
  }

  /** Автор контента (роль `AUTHOR`; не путать с автором конкретного модуля). */
  isAuthor(): boolean {
    return this.hasRole('AUTHOR');
  }

  /** Роли человека в школе по списку сборки (не роли записи). */
  schoolRoles(): readonly SchoolRole[] {
    return [...this.rolesInSchool];
  }

  /** Ментор школы по списку сборки. */
  isSchoolMentor(): boolean {
    return this.rolesInSchool.includes('MENTOR');
  }

  /** Организатор школы по списку сборки. */
  isSchoolOrganizer(): boolean {
    return this.rolesInSchool.includes('ORGANIZER');
  }

  // ── Мутации ──

  /** Добавление роли; роль уже есть — ничего не меняется. */
  addRole(role: UserRole, at: Timestamp): Result<void, never> {
    if (this.hasRole(role)) return ok();
    return this.change(at, (draft) => {
      draft.roles.push(role);
      return ok();
    });
  }

  /**
   * Снятие роли; роли нет — ничего не меняется. Последняя снятая роль
   * оставляет `GUEST` — без роли пользователь не остаётся.
   */
  removeRole(role: UserRole, at: Timestamp): Result<void, never> {
    if (!this.hasRole(role)) return ok();
    return this.change(at, (draft) => {
      const rest = draft.roles.filter((mine) => mine !== role);
      draft.roles = rest.length === 0 ? ['GUEST'] : rest;
      return ok();
    });
  }

  /** Вход в сообщество: выдаёт его роль (повтор — без изменений). */
  joinCommunity(community: UserCommunity, at: Timestamp): Result<void, never> {
    return this.addRole(COMMUNITY_ROLES[community], at);
  }

  /** Выход из сообщества: снимает его роль (нет роли — без изменений). */
  leaveCommunity(community: UserCommunity, at: Timestamp): Result<void, never> {
    return this.removeRole(COMMUNITY_ROLES[community], at);
  }
}
