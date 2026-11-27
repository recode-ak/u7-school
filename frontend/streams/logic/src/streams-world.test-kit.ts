import { expect } from 'bun:test';
import {
  GetModuleUcDef,
  ModuleErrors,
  type ModuleView,
} from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  ActivateStreamUcDef,
  ArchiveStreamUcDef,
  CompleteStreamUcDef,
  GetActiveStudentUcDef,
  GetStreamMembersUcDef,
  GetStreamUcDef,
  ListStreamsUcDef,
  StreamErrors,
  type StreamWithRights,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import {
  type AnyUseCaseDef,
  type DomainError,
  ErrorDef,
  err,
  ok,
} from 'dmg-core';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { StreamsTestSet } from './streams-test-set.test-kit';

// Мир тестов кода экранов потоков: что отвечают чтения и команды потоков.
// Права и признаки (`can*`, `isEnrolling`) приходят из ответа `getStream` как
// есть — тест их не вычисляет; команды двигают поток по таблице переходов
// домена. Имена и тексты вымышленные.

/** Зритель и ментор потоков. */
export const VIEWER = '00000000-0000-4000-8000-0000000a0001';
export const MENTOR = '00000000-0000-4000-8000-0000000a0002';
export const MENTOR_NAME = 'Алия Ментор';

/** Модуль потоков по умолчанию и его название. */
export const MODULE = '00000000-0000-4000-8000-0000000a0101';
export const MODULE_TITLE = 'Основы JavaScript';

/** Идентификатор потока по номеру. */
export const streamId = (n: number): string =>
  `00000000-0000-4000-8000-0000000b${String(n).padStart(4, '0')}`;

/** Старт потоков мира: 01.10.2026 05:00 UTC. */
export const START = Date.UTC(2026, 9, 1, 5);

const T0 = Date.UTC(2026, 7, 26, 10);

/** Поток мира: набор, права зрителя (никаких), модуль и ментор мира. */
export const streamOf = (
  n: number,
  extra: Partial<StreamWithRights> = {},
): StreamWithRights => ({
  uuid: streamId(n),
  schoolId: '00000000-0000-4000-8000-0000000a0201',
  mentorId: MENTOR,
  moduleId: MODULE,
  title: `Поток ${n}`,
  description: `Описание потока ${n}`,
  startDate: START,
  status: 'enrollment',
  contentSnapshot: [],
  requiresEnrollmentKey: false,
  canManage: false,
  canActivate: false,
  canComplete: false,
  canArchive: false,
  isEnrolling: true,
  createdAt: T0,
  updatedAt: T0,
  version: 1,
  ...extra,
});

/** Профиль ментора в ответе `getUsersByIds`. */
const mentorProfile = (): UserView => ({
  uuid: MENTOR,
  name: MENTOR_NAME,
  telegramId: 4_000_000_001,
  roles: ['MENTOR'],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

const moduleView = (title: string): ModuleView => ({
  uuid: MODULE,
  title,
  description: 'Модуль потока',
  authorId: MENTOR,
  status: 'published',
  projects: [],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

/** Отказ UC на проводе. */
export const refuse = (error: DomainError) => err(ErrorDef.serialize(error));

/** Контекст рендера с субъектом `uuid`: экран читает `context.subject.uuid`. */
export const subjectContext = (uuid: string = VIEWER) => ({
  subject: { uuid, hasRole: () => false },
});

/** Ожидаемый исход «перешёл на экран `screen` с этими параметрами». */
export const movedTo = (screen: string, params: Record<string, unknown>) => ({
  kind: 'moved' as const,
  address: { screen: expect.stringMatching(new RegExp(`/${screen}$`)), params },
});

/** Статусы потока по переходам команд. */
type Moves = Pick<
  StreamWithRights,
  'status' | 'isEnrolling' | 'canActivate' | 'canComplete' | 'canArchive'
>;

/**
 * Мир потоков. Порядок `streams` — порядок ответа `listStreams` внутри
 * статуса. Модуль без названия в `moduleTitle` — отказ `getModule`; без
 * записи в `members` — потока без студентов; без `reviews` — отзывов нет.
 */
export class StreamsWorld {
  readonly streams = new Map<string, StreamWithRights>();
  readonly members = new Map<string, readonly string[]>();
  readonly reviews = new Map<string, number>();
  readonly active = new Map<string, string>();
  moduleTitle: string | undefined = MODULE_TITLE;
  mentorKnown = true;

  /** Поток: свойства — как в ответе `getStream`. */
  withStream(stream: StreamWithRights): this {
    this.streams.set(stream.uuid, stream);
    return this;
  }

  /** Студенты потока по статусам. */
  withMembers(id: string, statuses: readonly string[]): this {
    this.members.set(id, statuses);
    return this;
  }

  /** Число отзывов потока. */
  withReviews(id: string, count: number): this {
    this.reviews.set(id, count);
    return this;
  }

  /** Живая запись человека в потоке. */
  withActive(userId: string, id: string): this {
    this.active.set(userId, id);
    return this;
  }

  /** Модуль потока не читается: `getModule` отказывает. */
  withoutModule(): this {
    this.moduleTitle = undefined;
    return this;
  }

  /** Профиль ментора не находится. */
  withoutMentor(): this {
    this.mentorKnown = false;
    return this;
  }

  /** Набор потоков с кодом и мир, отвечающий на чтения и команды. */
  kit(): RuntimeKit {
    const kit = new RuntimeKit(StreamsTestSet.codes());
    this.answerReads(kit);
    this.answerCommand(kit, ActivateStreamUcDef, () => ({
      status: 'active',
      isEnrolling: false,
      canActivate: false,
      canComplete: true,
      canArchive: false,
    }));
    this.answerCommand(kit, CompleteStreamUcDef, () => ({
      status: 'completed',
      isEnrolling: false,
      canActivate: false,
      canComplete: false,
      canArchive: true,
    }));
    this.answerCommand(kit, ArchiveStreamUcDef, () => ({
      status: 'archived',
      isEnrolling: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
    }));
    return kit;
  }

  private answerReads(kit: RuntimeKit): void {
    kit.ucs.answer(ListStreamsUcDef, (call) => {
      const status = (call.input as { status?: string }).status;
      return ok(
        [...this.streams.values()].filter(
          (stream) => status === undefined || stream.status === status,
        ),
      );
    });
    kit.ucs.answer(GetStreamUcDef, (call) => {
      const id = (call.input as { streamId: string }).streamId;
      const stream = this.streams.get(id);
      return stream === undefined
        ? refuse(StreamErrors.NOT_FOUND.make({ streamId: id }))
        : ok(stream);
    });
    kit.ucs.answer(GetStreamMembersUcDef, (call) => {
      const id = (call.input as { streamId: string }).streamId;
      const statuses = this.members.get(id) ?? [];
      return ok({
        mentorId: MENTOR,
        students: statuses.map((status, i) => ({
          studentId: `00000000-0000-4000-8000-0000000c${String(i).padStart(4, '0')}`,
          userId: `00000000-0000-4000-8000-0000000d${String(i).padStart(4, '0')}`,
          status,
          neverStarted: false,
          inProgress: status === 'enrolled' || status === 'active',
        })),
      });
    });
    kit.ucs.answer(GetUsersByIdsUcDef, () =>
      ok(this.mentorKnown ? [mentorProfile()] : []),
    );
    kit.ucs.answer(GetModuleUcDef, (call) => {
      const id = (call.input as { moduleId: string }).moduleId;
      return this.moduleTitle === undefined
        ? refuse(ModuleErrors.NOT_FOUND.make({ moduleId: id }))
        : ok(moduleView(this.moduleTitle));
    });
    kit.ucs.answer(ListScopeFactsUcDef, (call) => {
      const id = (call.input as { scopeId: string }).scopeId;
      const reviewsCount = this.reviews.get(id) ?? 0;
      return ok({ hasReviews: reviewsCount > 0, reviewsCount });
    });
    kit.ucs.answer(GetActiveStudentUcDef, (call) => {
      const userId = (call.input as { userId: string }).userId;
      const id = this.active.get(userId);
      if (id === undefined) return ok({});
      const stream = this.streams.get(id);
      return ok({
        student: this.student(userId, id),
        ...(stream === undefined ? {} : { stream }),
      });
    });
  }

  /** Команда по `streamId` меняет поток и отвечает пустым успехом. */
  private answerCommand(
    kit: RuntimeKit,
    uc: AnyUseCaseDef,
    move: () => Moves,
  ): void {
    kit.ucs.answer(uc, (call) => {
      const id = (call.input as { streamId: string }).streamId;
      const stream = this.streams.get(id);
      if (stream === undefined) {
        return refuse(StreamErrors.NOT_FOUND.make({ streamId: id }));
      }
      const moved = move();
      this.streams.set(id, {
        ...stream,
        ...moved,
        canComplete: stream.canManage && moved.canComplete,
        canArchive: stream.canManage && moved.canArchive,
      });
      return ok({});
    });
  }

  private student(userId: string, id: string) {
    return {
      uuid: '00000000-0000-4000-8000-0000000e0001',
      streamId: id,
      userId,
      enrolledAt: T0,
      status: 'active' as const,
      currentStepId: '00000000-0000-4000-8000-0000000e0002',
      steps: [],
      createdAt: T0,
      updatedAt: T0,
      version: 1,
      outcome: { category: 'in_progress' as const, signs: [] },
      inProgress: true,
      enrolled: false,
      neverStarted: false,
      passed: false,
    };
  }
}
