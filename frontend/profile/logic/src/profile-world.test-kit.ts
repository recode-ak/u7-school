import { expect } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { GetUserReviewStatsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
  type UserStudyRow,
} from '@u7-scl/domain/stream/contract';
import {
  GetUserUcDef,
  RenameUserUcDef,
  SetTimeZoneUcDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import type { ProfileScreenDef } from '@u7-scl/ui';
import { type DomainError, ErrorDef, err, ok } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { ProfileTestSet } from './profile-test-set.test-kit';

// Мир тестов кода профиля: что отвечают чтения и команды человека. Карточка
// и настройки читают одну запись человека (`getUser`) и не пересчитывают её;
// сводка учёбы, счётчик отзывов и списки «веду потоки», «писал курсы»,
// «писал модули» мир отдаёт как есть: что из них показать, решает код экрана.
// Кто смотрит, определяет субъект контекста. В записи человека есть
// `telegramId` и роли: на экран они попадать не должны. Имена вымышленные.

/** Данные карточки профиля — как их описывает Def экрана. */
export type ProfileData = DataOf<typeof ProfileScreenDef>;

/** Человек, чья карточка открыта, и читатель-чужой. */
export const OWNER = '00000000-0000-4000-8000-0000000c0001';
export const VIEWER = '00000000-0000-4000-8000-0000000c0002';

/** День регистрации человека мира: 01.06.2026 10:00 UTC. */
export const CREATED_AT = Date.UTC(2026, 5, 1, 10);

/** Запись человека мира: пригодное имя, ник, Telegram-идентификатор и роли. */
export const personOf = (extra: Partial<UserView> = {}): UserView => ({
  uuid: OWNER,
  name: 'Марина Иванова',
  telegramId: 424_242,
  roles: ['GUEST'],
  nick: 'marina_u7',
  nameSource: 'given',
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  version: 0,
  ...extra,
});

/** Участие в потоке номер `n`: учится, название по номеру. */
export const studyRow = (
  n: number,
  extra: Partial<UserStudyRow> = {},
): UserStudyRow => ({
  studentId: `00000000-0000-4000-8000-0000000d${String(n).padStart(4, '0')}`,
  streamId: `00000000-0000-4000-8000-0000000e${String(n).padStart(4, '0')}`,
  title: `Поток ${n}`,
  enrolledAt: CREATED_AT,
  status: 'active',
  ...extra,
});

/** Контекст рендера с субъектом: ему экран читает только `uuid`. */
export const subjectContext = (uuid: string) => ({ subject: { uuid } });

/** Отказ UC на проводе. */
export const refuse = (error: DomainError) => err(ErrorDef.serialize(error));

/** Ожидаемый исход «перешёл на экран `screen` с этими параметрами». */
export const movedTo = (screen: string, params: Record<string, unknown>) => ({
  kind: 'moved' as const,
  address: { screen: expect.stringMatching(new RegExp(`/${screen}$`)), params },
});

const anyOf = (count: number) =>
  Array.from({ length: count }, (_, n) => ({ uuid: `item-${n}` }));

/** Мир профиля: запись человека, его участия, отзывы и то, что он ведёт или написал. */
export class ProfileWorld {
  private person = personOf();
  private study: readonly UserStudyRow[] = [];
  private received = 0;
  private mentored = 0;
  private courses = 0;
  private modules = 0;

  /** Запись человека: поля поверх `personOf()`. */
  withPerson(extra: Partial<UserView>): this {
    this.person = personOf(extra);
    return this;
  }

  /** Участия человека в потоках — в порядке, как их отдаёт домен. */
  withStudy(rows: readonly UserStudyRow[]): this {
    this.study = rows;
    return this;
  }

  /** Человек получил `received` отзывов. */
  withReviews(received: number): this {
    this.received = received;
    return this;
  }

  /** Человек ведёт `count` потоков. */
  withMentoredStreams(count: number): this {
    this.mentored = count;
    return this;
  }

  /** Человек автор `count` курсов. */
  withCourses(count: number): this {
    this.courses = count;
    return this;
  }

  /** Человек автор `count` опубликованных модулей. */
  withModules(count: number): this {
    this.modules = count;
    return this;
  }

  /** Набор профиля с кодом и мир, отвечающий на чтения и команды. */
  kit(): RuntimeKit {
    const kit = new RuntimeKit(ProfileTestSet.codes());
    kit.ucs.answer(GetUserUcDef, () => ok(this.person));
    kit.ucs.answer(RenameUserUcDef, () => ok(this.person));
    kit.ucs.answer(SetTimeZoneUcDef, () => ok(this.person));
    kit.ucs.answer(GetUserStudyUcDef, () => ok({ streams: [...this.study] }));
    kit.ucs.answer(GetUserReviewStatsUcDef, () =>
      ok({ received: this.received, streams: 0 }),
    );
    kit.ucs.answer(ListStreamsUcDef, () => ok(anyOf(this.mentored)));
    kit.ucs.answer(ListCoursesUcDef, () => ok(anyOf(this.courses)));
    kit.ucs.answer(ListModulesUcDef, () => ok(anyOf(this.modules)));
    return kit;
  }
}
