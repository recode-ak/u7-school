import { expect } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  MessageErrors,
  type MessageView,
  SendMessageUcDef,
} from '@u7-scl/domain/messages/contract';
import {
  GetReviewOccasionsUcDef,
  GetUserReviewStatsUcDef,
  ListMyReviewsUcDef,
  ListReviewsAboutUcDef,
  type ReviewSnapshot,
} from '@u7-scl/domain/peer-review/contract';
import {
  GetStreamUcDef,
  GetUserMentoringUcDef,
  GetUserStudyUcDef,
  ListStreamsUcDef,
  StreamErrors,
  type UserMentoringRow,
  type UserMentoringSummary,
  type UserStudyRow,
  type UserStudySummary,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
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

/** Сообщение мира: записанное и показанное уведомлением. */
export const MESSAGE_ID = '00000000-0000-4000-8000-0000000c0005';

/** Вид сообщения мира: от владельца карточки читателю. */
export const messageViewOf = (): MessageView => ({
  messageId: MESSAGE_ID,
  fromUserId: OWNER,
  toUserId: VIEWER,
  text: 'Привет! Можно вопрос по заданию?',
  createdAt: CREATED_AT,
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

/** Старт потоков мира: 01.08.2026 04:00 UTC. */
export const STREAM_START = Date.UTC(2026, 7, 1, 4);

/** Ментор потока повода в мире отзывов. */
export const MENTOR = '00000000-0000-4000-8000-0000000c0003';

/** Автор отзывов мира по умолчанию. */
export const AUTHOR = '00000000-0000-4000-8000-0000000c0004';

/** Итог студента — открытие кампании: 20.09.2026 10:00 UTC; отзывы пишутся в следующие дни. */
export const SETTLED_AT = Date.UTC(2026, 8, 20, 10);

const DAY = 86_400_000;

/** Имена людей мира отзывов: читаются одним `getUsersByIds`. */
export const WORLD_NAMES: Readonly<Record<string, string>> = {
  [OWNER]: 'Марина Иванова',
  [VIEWER]: 'Аскар Нурланов',
  [AUTHOR]: 'Иван Студент',
  [MENTOR]: 'Алексей Ментор',
};

const idOf = (prefix: string, n: number) =>
  `00000000-0000-4000-8000-${prefix}${String(n).padStart(4, '0')}`;

/** Поток отзыва номер `n` в мире. */
export const streamIdOf = (n: number) => idOf('0000000f', n);

/** Кампания отзыва номер `n` в мире. */
export const campaignIdOf = (n: number) => idOf('0000000b', n);

/** Отзыв номер `n`: студент о менторе, автор прошёл поток; создан через `n` дней после итога. */
export const reviewOf = (
  n: number,
  extra: Partial<ReviewSnapshot> = {},
): ReviewSnapshot => ({
  reviewId: idOf('0000000a', n),
  scopeId: streamIdOf(n),
  campaignId: campaignIdOf(n),
  authorId: AUTHOR,
  direction: 'student_mentor',
  authorOutcome: 'completed_passed',
  text: `Отзыв номер ${n}`,
  createdAt: SETTLED_AT + n * DAY,
  ...extra,
});

/** Поток номер `n` менторской сводки: завершён, трое участников, исходов нет. */
export const mentoringRow = (
  n: number,
  extra: Partial<UserMentoringRow> = {},
): UserMentoringRow => ({
  streamId: streamIdOf(n),
  title: `Поток ${n}`,
  status: 'completed',
  startDate: STREAM_START,
  students: 3,
  outcomes: [],
  ...extra,
});

const titlesOf = (count: number, noun: string) =>
  Array.from({ length: count }, (_, n) => `${noun} ${n + 1}`);

const anyOf = (count: number) =>
  Array.from({ length: count }, (_, n) => ({ uuid: `item-${n}` }));

/** Мир профиля: запись человека, его участия, отзывы и то, что он ведёт или написал. */
export class ProfileWorld {
  private person = personOf();
  private study: readonly UserStudyRow[] = [];
  private studySummary: UserStudySummary | undefined;
  private received = 0;
  private reviewedStreams = 0;
  private mentored = 0;
  private courses: readonly string[] = [];
  private modules: readonly string[] = [];
  private mentoring: readonly UserMentoringRow[] = [];
  private mentoringSummary: UserMentoringSummary | undefined;
  private about: readonly ReviewSnapshot[] = [];
  private mine: readonly ReviewSnapshot[] = [];
  private unreachable = false;
  private stream: { title: string; startDate: number } | undefined = {
    title: 'JS Core — Поток 1',
    startDate: STREAM_START,
  };

  /** Отправка отказывает: адресат закрыл бота (`MESSAGE_RECIPIENT_UNREACHABLE`). */
  withUnreachableSend(): this {
    this.unreachable = true;
    return this;
  }

  /** Запись человека: поля поверх `personOf()`. */
  withPerson(extra: Partial<UserView>): this {
    this.person = personOf(extra);
    return this;
  }

  /** Участия человека в потоках — в порядке, как их отдаёт домен — и итоги учёбы. */
  withStudy(rows: readonly UserStudyRow[], summary?: UserStudySummary): this {
    this.study = rows;
    this.studySummary = summary;
    return this;
  }

  /** Человек получил `received` отзывов в `streams` потоках. */
  withReviews(received: number, streams = 0): this {
    this.received = received;
    this.reviewedStreams = streams;
    return this;
  }

  /** Потоки, где человек ментор, и итоги менторства — как их отдаёт домен. */
  withMentoring(
    rows: readonly UserMentoringRow[],
    summary?: UserMentoringSummary,
  ): this {
    this.mentoring = rows;
    this.mentoringSummary = summary;
    return this;
  }

  /** Отзывы о человеке (`listReviewsAbout`) — новые сверху. */
  withReviewsAbout(reviews: readonly ReviewSnapshot[]): this {
    this.about = reviews;
    return this;
  }

  /** Отзывы вызывающему (`listMyReviews`) — новые сверху. */
  withMyReviews(reviews: readonly ReviewSnapshot[]): this {
    this.mine = reviews;
    return this;
  }

  /** Поток отзыва: название и старт; `undefined` — потока нет (`STREAM_NOT_FOUND`). */
  withStream(stream: { title: string; startDate: number } | undefined): this {
    this.stream = stream;
    return this;
  }

  /** Человек ведёт `count` потоков. */
  withMentoredStreams(count: number): this {
    this.mentored = count;
    return this;
  }

  /** Человек автор `count` курсов: «Курс 1», «Курс 2» … */
  withCourses(count: number): this {
    this.courses = titlesOf(count, 'Курс');
    return this;
  }

  /** Человек автор курсов с этими названиями. */
  withCourseTitles(titles: readonly string[]): this {
    this.courses = titles;
    return this;
  }

  /** Человек автор `count` опубликованных модулей: «Модуль 1», «Модуль 2» … */
  withModules(count: number): this {
    this.modules = titlesOf(count, 'Модуль');
    return this;
  }

  /** Человек автор опубликованных модулей с этими названиями. */
  withModuleTitles(titles: readonly string[]): this {
    this.modules = titles;
    return this;
  }

  /** Набор профиля с кодом и мир, отвечающий на чтения и команды. */
  kit(): RuntimeKit {
    const kit = new RuntimeKit(ProfileTestSet.codes());
    kit.ucs.answer(GetUserUcDef, () => ok(this.person));
    kit.ucs.answer(RenameUserUcDef, () => ok(this.person));
    kit.ucs.answer(SetTimeZoneUcDef, () => ok(this.person));
    kit.ucs.answer(SendMessageUcDef, (call) =>
      this.unreachable
        ? refuse(
            MessageErrors.RECIPIENT_UNREACHABLE.make({
              toUserId: (call.input as { toUserId: string }).toUserId,
            }),
          )
        : ok({ messageId: MESSAGE_ID }),
    );
    kit.ucs.answer(GetUserStudyUcDef, () =>
      ok({
        streams: [...this.study],
        ...(this.studySummary === undefined
          ? {}
          : { summary: this.studySummary }),
      }),
    );
    kit.ucs.answer(GetUserReviewStatsUcDef, () =>
      ok({ received: this.received, streams: this.reviewedStreams }),
    );
    kit.ucs.answer(ListStreamsUcDef, () => ok(anyOf(this.mentored)));
    kit.ucs.answer(ListCoursesUcDef, () =>
      ok(this.courses.map((title, n) => ({ uuid: `course-${n}`, title }))),
    );
    kit.ucs.answer(ListModulesUcDef, () =>
      ok(this.modules.map((title, n) => ({ uuid: `module-${n}`, title }))),
    );
    kit.ucs.answer(GetUserMentoringUcDef, () =>
      ok({
        streams: [...this.mentoring],
        ...(this.mentoringSummary === undefined
          ? {}
          : { summary: this.mentoringSummary }),
      }),
    );
    kit.ucs.answer(ListReviewsAboutUcDef, () =>
      ok({ reviews: [...this.about] }),
    );
    kit.ucs.answer(ListMyReviewsUcDef, () => ok({ reviews: [...this.mine] }));
    kit.ucs.answer(GetReviewOccasionsUcDef, (call) => {
      const asked = (call.input as { campaignIds: string[] }).campaignIds;
      const known = [...this.about, ...this.mine];
      return ok({
        occasions: asked
          .map((id) => known.find((review) => review.campaignId === id))
          .filter((review) => review !== undefined)
          .map((review) => ({
            campaignId: review.campaignId,
            context: 'stream_fate',
            scopeId: review.scopeId,
            subjectId: review.authorId,
            subjectOutcome: 'completed_passed',
            mentorId: MENTOR,
            openedAt: SETTLED_AT,
          })),
      });
    });
    kit.ucs.answer(GetStreamUcDef, (call) =>
      this.stream === undefined
        ? refuse(
            StreamErrors.NOT_FOUND.make({
              streamId: (call.input as { streamId: string }).streamId,
            }),
          )
        : ok({
            uuid: (call.input as { streamId: string }).streamId,
            ...this.stream,
          }),
    );
    kit.ucs.answer(GetUsersByIdsUcDef, (call) =>
      ok(
        (call.input as { userIds: string[] }).userIds
          .filter((id) => WORLD_NAMES[id] !== undefined)
          .map((id) => ({ uuid: id, name: WORLD_NAMES[id] })),
      ),
    );
    return kit;
  }
}
