import type { TimeZoneVo } from '@u7-scl/kernel';
import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import * as v from 'valibot';
import { UserErrors } from './user.errors';
import {
  COMMUNITY_ROLES,
  type UserCommunity,
  type UserDirectChannel,
  type UserRole,
  UserState,
} from './user.state';
import { USER_NAME_DEFAULT, UserName } from './user-name';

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

/** Вход создания: имя и ник — сырые, из Telegram. Роль — всегда гость. */
export type CreateUser = {
  uuid: string;
  telegramId: number;
  name?: string | undefined;
  nick?: string | undefined;
};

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

  /**
   * Новый гость: роль `GUEST`, личный канал открыт — регистрация и есть личное
   * обращение к боту. Пригодное имя — очищенное, без `nameSource`; непригодное
   * или нет — «Без имени» и `nameSource: 'default'`. Пустой ник не пишется.
   */
  static create(input: CreateUser, at: Timestamp): Result<UserAr, never> {
    const parsed = v.safeParse(UserName, input.name ?? '');
    const nick = input.nick?.trim();
    const state: UserState = {
      ...UserAr.newState(input.uuid, at),
      name: parsed.success ? parsed.output : USER_NAME_DEFAULT,
      telegramId: input.telegramId,
      roles: ['GUEST'],
      directChannel: 'open',
    };
    if (!parsed.success) state.nameSource = 'default';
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

  /** Имя подставлено по умолчанию — человека стоит попросить назвать себя. */
  isNameDefault(): boolean {
    return this.state.nameSource === 'default';
  }

  /** Можно ли писать в личку бота: неизвестный признак считается `open`. */
  isDirectChannelReachable(): boolean {
    return this.state.directChannel !== 'blocked';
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

  /**
   * Имя, заданное человеком: приходит очищенным схемой `UserName` входа UC,
   * источник — `given`. То же имя при `given` — без изменений.
   */
  rename(name: string, at: Timestamp): Result<void, never> {
    if (this.state.name === name && this.state.nameSource === 'given') {
      return ok();
    }
    return this.change(at, (draft) => {
      draft.name = name;
      draft.nameSource = 'given';
      return ok();
    });
  }

  /**
   * Имя по умолчанию: «Без имени» и `nameSource: 'default'`, даже если имя
   * задано человеком. Пригодно ли прежнее имя, метод не знает — решает
   * вызывающий по `UserName`. Уже такое имя — без изменений.
   */
  resetName(at: Timestamp): Result<void, never> {
    if (
      this.state.name === USER_NAME_DEFAULT &&
      this.state.nameSource === 'default'
    ) {
      return ok();
    }
    return this.change(at, (draft) => {
      draft.name = USER_NAME_DEFAULT;
      draft.nameSource = 'default';
      return ok();
    });
  }

  /**
   * Имя из Telegram, очищенное оператором (миграция имён): приходит очищенным
   * схемой `UserName`, источник снимается — как у пригодного имени при
   * регистрации. Имя, заданное человеком, вызывающий не трогает. То же имя без
   * источника — без изменений.
   */
  cleanName(name: string, at: Timestamp): Result<void, never> {
    if (this.state.name === name && this.state.nameSource === undefined) {
      return ok();
    }
    return this.change(at, (draft) => {
      draft.name = name;
      delete draft.nameSource;
      return ok();
    });
  }

  /** Часовая зона; `undefined` — сброс к зоне школы (ключ убирается). Та же — без изменений. */
  setTimeZone(
    timeZone: TimeZoneVo | undefined,
    at: Timestamp,
  ): Result<void, never> {
    if (this.state.timeZone === timeZone) return ok();
    return this.change(at, (draft) => {
      if (timeZone === undefined) delete draft.timeZone;
      else draft.timeZone = timeZone;
      return ok();
    });
  }

  /**
   * Ник из Telegram: края обрезаются, пустой или нет — ник снят. Сравнение
   * точное (смена регистра — изменение); тот же — без изменений.
   */
  syncNick(nick: string | undefined, at: Timestamp): Result<void, never> {
    const trimmed = nick?.trim();
    const next = trimmed === '' ? undefined : trimmed;
    if (this.state.nick === next) return ok();
    return this.change(at, (draft) => {
      if (next === undefined) delete draft.nick;
      else draft.nick = next;
      return ok();
    });
  }

  /** Признак личного канала от самого человека; тот же — без изменений. */
  setDirectChannel(
    channel: UserDirectChannel,
    at: Timestamp,
  ): Result<void, never> {
    if (this.state.directChannel === channel) return ok();
    return this.change(at, (draft) => {
      draft.directChannel = channel;
      return ok();
    });
  }
}
