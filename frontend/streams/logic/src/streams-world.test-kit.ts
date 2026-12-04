import { expect } from 'bun:test';
import {
  type ContentSnapshot,
  GetModulePlaceUcDef,
  GetModuleUcDef,
  ModuleErrors,
  type ModuleView,
  StepErrors,
  type StepView,
} from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  ActivateStreamUcDef,
  ArchiveStreamUcDef,
  CompleteStreamUcDef,
  DropStudentUcDef,
  EnrollStudentUcDef,
  GetActiveStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamLessonStepsUcDef,
  GetStreamMembersUcDef,
  GetStreamStepUcDef,
  GetStreamUcDef,
  GetStudentInactivityUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
  ListStreamsUcDef,
  MarkAbandonedUcDef,
  type NavigationTree,
  SetNextPreferenceUcDef,
  StreamErrors,
  type StreamWithRights,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import {
  type AnyUseCaseDef,
  CoreErrors,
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
// домена. Запись и уход — по минимуму домена: слово сверяется строго, живая
// запись появляется и исчезает; прочие отказы тест задаёт сам. Попытки слова
// мир ведёт простым счётом: неверное слово — исход `wrong_key` с остатком,
// третье запирает запись на срок `LOCKED_UNTIL`, дальше — отказ; время мир не
// считает (окно и серию проверяет домен). Чтение попыток для экрана записи —
// в `EnrollWorld` (`streams-enroll-world.test-kit.ts`). Ссылку школы в группу
// студентов (`getGroupInvite`) мир отдаёт из `withGroupInvite` как есть:
// есть ли у человека основание, решает домен, экраны это не пересчитывают.
// Имена и тексты вымышленные.

/** Зритель и ментор потоков. */
export const VIEWER = '00000000-0000-4000-8000-0000000a0001';
export const MENTOR = '00000000-0000-4000-8000-0000000a0002';
export const MENTOR_NAME = 'Алия Ментор';

/** Модуль потоков по умолчанию и его название. */
export const MODULE = '00000000-0000-4000-8000-0000000a0101';
export const MODULE_TITLE = 'Основы JavaScript';
/** Следующий модуль курса после модуля мира (`withNextModule`). */
export const NEXT_MODULE = '00000000-0000-4000-8000-0000000a0102';

/** Идентификатор потока по номеру. */
export const streamId = (n: number): string =>
  `00000000-0000-4000-8000-0000000b${String(n).padStart(4, '0')}`;

/** Старт потоков мира: 01.10.2026 05:00 UTC. */
export const START = Date.UTC(2026, 9, 1, 5);

/** День школы (Asia/Oral, UTC+5) у `START`: его отдаёт `getStream`, карточка и форма берут день из него. */
export const START_DAY = '2026-10-01';

const T0 = Date.UTC(2026, 7, 26, 10);

/** Срок, до которого мир запирает запись после третьего неверного слова. */
export const LOCKED_UNTIL = T0 + 15 * 60 * 1000;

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
  startDay: START_DAY,
  startTime: '19:00 (UTC+5)',
  status: 'enrollment',
  contentSnapshot: [],
  requiresEnrollmentKey: false,
  canManage: false,
  canActivate: false,
  canComplete: false,
  canArchive: false,
  canEditDescription: false,
  canEditEnrollment: false,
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

/** Профиль кандидата в ответе `getUsersByIds`. */
export const candidateProfile = (): UserView => ({
  uuid: CANDIDATE_USER,
  name: CANDIDATE_NAME,
  telegramId: 4_000_000_005,
  roles: ['GUEST'],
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

/** Идентификатор узла программы: `kind` — группа, `n` — номер. */
const programUuid = (kind: string, n: number): string =>
  `00000000-0000-4000-8000-${kind}${String(n).padStart(4, '0')}`;

export const projectId = (n: number): string => programUuid('000000f1', n);
export const lessonId = (n: number): string => programUuid('000000f2', n);
export const stepId = (n: number): string => programUuid('000000f3', n);

/** Запись студента мира — одна на всех, её `uuid` ключ дерева прогресса. */
export const STUDENT_RECORD = '00000000-0000-4000-8000-0000000e0001';

/** Кандидат на снятие: запись и человек (профиль — по `withCandidate`). */
export const CANDIDATE_RECORD = '00000000-0000-4000-8000-0000000e0003';
export const CANDIDATE_USER = '00000000-0000-4000-8000-0000000a0005';
export const CANDIDATE_NAME = 'Иван Студентов';

/** Студент потока программы и посторонний (учится в другом потоке). */
export const STUDENT = '00000000-0000-4000-8000-0000000a0003';
export const OUTSIDER = '00000000-0000-4000-8000-0000000a0004';

/**
 * Снимок программы: проект 1 «Основы» (урок 1 «Переменные» — шаги 1–3, урок 2
 * «Функции» — шаг 4) и проект 2 «Массивы» (урок 3 «Методы» — шаг 5).
 * Названия с декором и префиксами: код чистит их сам.
 */
export const PROGRAM_SNAPSHOT: ContentSnapshot = [
  {
    projectId: projectId(1),
    projectTitle: '🚀 Проект: Основы JavaScript',
    lessons: [
      {
        lessonId: lessonId(1),
        lessonTitle: 'Урок: Переменные',
        stepIds: [stepId(1), stepId(2), stepId(3)],
      },
      {
        lessonId: lessonId(2),
        lessonTitle: 'Функции',
        stepIds: [stepId(4)],
      },
    ],
  },
  {
    projectId: projectId(2),
    projectTitle: 'Массивы',
    lessons: [
      { lessonId: lessonId(3), lessonTitle: 'Методы', stepIds: [stepId(5)] },
    ],
  },
];

/** Шаг мира: заголовок, статус в курсе и тело (текст, код или файл). */
type StepSeed = {
  readonly title: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly body:
    | { readonly kind: 'text'; readonly text: string }
    | { readonly kind: 'code'; readonly code: string }
    | { readonly kind: 'file'; readonly name: string };
};

/** Шаги мира по номеру (`stepId(n)`). */
export const PROGRAM_STEPS: Readonly<Record<number, StepSeed>> = {
  1: {
    title: 'Что такое переменная',
    status: 'published',
    body: {
      kind: 'text',
      text: '# Переменные\n\nИспользуй `let` и **const**.',
    },
  },
  2: {
    title: 'Шаг 2: Объявление',
    status: 'published',
    body: { kind: 'code', code: 'let a = 1;\nconst b = 2;' },
  },
  3: {
    title: '🚧 Задание',
    status: 'draft',
    body: { kind: 'file', name: 'task.pdf' },
  },
  4: {
    title: 'Стрелочные функции',
    status: 'archived',
    body: { kind: 'text', text: 'Тело четвёртого шага.' },
  },
  5: {
    title: 'Map и filter',
    status: 'published',
    body: { kind: 'text', text: 'Тело пятого шага.' },
  },
};

const stepView = (n: number): StepView => {
  const seed = PROGRAM_STEPS[n];
  if (seed === undefined) throw new Error(`нет шага ${n} в мире`);
  const base = {
    uuid: stepId(n),
    moduleId: MODULE,
    description: seed.title,
    status: seed.status,
    createdAt: T0,
    updatedAt: T0,
    version: 1,
  };
  if (seed.body.kind === 'text') {
    return { ...base, kind: 'text', content: seed.body.text };
  }
  if (seed.body.kind === 'code') {
    return {
      ...base,
      kind: 'code',
      content: '',
      code: seed.body.code,
      language: 'js',
    };
  }
  return {
    ...base,
    kind: 'file',
    content: '',
    file: {
      uuid: programUuid('000000f4', n),
      name: seed.body.name,
      mimeType: 'application/pdf',
      size: 10,
    },
  };
};

/**
 * Дерево прогресса студента потока программы: шаг 1 пройден, шаг 2 текущий,
 * шаг 3 и всё дальше закрыто. Проект 1 идёт (0 из 2 уроков пройдено), урок 1
 * идёт (1 из 3 шагов).
 */
export const PROGRAM_TREE: NavigationTree = {
  projects: [
    {
      projectId: projectId(1),
      title: '🚀 Проект: Основы JavaScript',
      status: 'current',
      completedLessons: 0,
      totalLessons: 2,
      lessons: [
        {
          lessonId: lessonId(1),
          title: 'Урок: Переменные',
          status: 'current',
          completedSteps: 1,
          totalSteps: 3,
          steps: [
            { stepId: stepId(1), status: 'completed', index: 1 },
            { stepId: stepId(2), status: 'current', index: 2 },
            { stepId: stepId(3), status: 'locked', index: 3 },
          ],
        },
        {
          lessonId: lessonId(2),
          title: 'Функции',
          status: 'locked',
          completedSteps: 0,
          totalSteps: 1,
          steps: [{ stepId: stepId(4), status: 'locked', index: 1 }],
        },
      ],
    },
    {
      projectId: projectId(2),
      title: 'Массивы',
      status: 'locked',
      completedLessons: 0,
      totalLessons: 1,
      lessons: [
        {
          lessonId: lessonId(3),
          title: 'Методы',
          status: 'locked',
          completedSteps: 0,
          totalSteps: 1,
          steps: [{ stepId: stepId(5), status: 'locked', index: 1 }],
        },
      ],
    },
  ],
};

/** Кандидат на снятие в мире: дни без активности, учится ли, есть ли профиль. */
type CandidateSeed = {
  readonly days: number;
  readonly inProgress: boolean;
  readonly named: boolean;
};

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
/** Статус записи человека в потоке мира. */
export type RecordStatus =
  | 'enrolled'
  | 'active'
  | 'abandoned'
  | 'advanced'
  | 'not_advanced';

/** Выбор «что дальше» завершённой записи. */
export type NextPreference = 'wants_next' | 'wants_repeat' | 'undecided';

/** Ответ `getEnrollmentAttempts`: остаток попыток и срок блокировки, если она идёт. */
export type AttemptsView = {
  readonly attemptsLeft: number;
  readonly lockedUntil?: number;
};

/** Запись зрителя в потоке: статус и, у завершённой, выбор «что дальше». */
export type WorldRecord = {
  readonly status: RecordStatus;
  readonly preference?: NextPreference;
  /** Завершённая запись без `completionDetails`: выбор «что дальше» не делался. */
  readonly unchosen?: true;
};

export class StreamsWorld {
  readonly streams = new Map<string, StreamWithRights>();
  readonly members = new Map<string, readonly string[]>();
  readonly reviews = new Map<string, number>();
  readonly active = new Map<string, string>();
  /** Кодовые слова потоков: поток без записи в карте слова не требует. */
  readonly keys = new Map<string, string>();
  /** Кто записывается: `enrollStudent` берёт субъекта из вызывающего, порт его не передаёт. */
  enrollee = VIEWER;
  /** Отказ записи вместо ответа мира: правила домена (допуск, шаги, ментор) тест не пересчитывает. */
  enrollRefusal: DomainError | undefined;
  /** Попытки слова зрителя по потокам (ответ `getEnrollmentAttempts`); нет записи — три попытки. */
  readonly attempts = new Map<string, AttemptsView>();
  /** Дерево прогресса записи студента; нет — `getStudentProgress` отказывает. */
  tree: NavigationTree | undefined;
  /** Запись жива, а прогресса в ответе нет: экран программы закрывается отказом. */
  progressGone = false;
  /** Шаги потока программы: есть — `getStreamLessonSteps`/`getStreamStep` отвечают. */
  program = false;
  /** Шаги, чьё чтение `getStreamStep` отвечает отказом. */
  readonly refusedSteps = new Set<string>();
  moduleTitle: string | undefined = MODULE_TITLE;
  mentorKnown = true;
  /** Кандидат на снятие; нет — `getStudentInactivity` отказывает `NOT_FOUND`. */
  candidate: CandidateSeed | undefined;
  /** Отказ снятия вместо ответа мира: правила домена (права, статус) тест не пересчитывает. */
  abandonRefusal: DomainError | undefined;
  /** Записи зрителя по потокам: `getStudentInStream` отдаёт их, `setNextPreference` правит выбор. */
  readonly records = new Map<string, WorldRecord>();
  /** Отказ выбора «что дальше» вместо ответа мира: правила домена тест не пересчитывает. */
  nextRefusal: DomainError | undefined;
  /** Ссылка школы в группу студентов — ответ `getGroupInvite`; нет — ответ пустой (у человека нет основания или школа ссылки не задала). */
  groupInvite: string | undefined;
  /**
   * Место модуля мира в курсе для `getModulePlace`: `next` — следующий модуль,
   * `last` — модуль последний, `refused` — чтение отказывает. По умолчанию — последний.
   */
  modulePlace: 'next' | 'last' | 'refused' = 'last';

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

  /** Поток со словом: слово сверяет `enrollStudent` строго, `getStream` отдаёт признак. */
  withKeyedStream(
    n: number,
    key: string,
    extra: Partial<StreamWithRights> = {},
  ): this {
    this.keys.set(streamId(n), key);
    return this.withStream(
      streamOf(n, { requiresEnrollmentKey: true, ...extra }),
    );
  }

  /** Попытки слова потока `n`: сколько осталось и, если запись закрыта, до какого момента. */
  withAttempts(n: number, attempts: AttemptsView): this {
    this.attempts.set(streamId(n), attempts);
    return this;
  }

  /** Запись отказывает этой ошибкой при любом слове. */
  withEnrollRefusal(error: DomainError): this {
    this.enrollRefusal = error;
    return this;
  }

  /**
   * Запись зрителя в потоке с исходом `status`; у завершённой выбор — `preference`
   * (по умолчанию `undecided`, как оставляет завершение).
   */
  withRecord(
    id: string,
    status: RecordStatus,
    preference?: NextPreference,
  ): this {
    const completed = status === 'advanced' || status === 'not_advanced';
    this.records.set(id, {
      status,
      ...(completed ? { preference: preference ?? 'undecided' } : {}),
    });
    return this;
  }

  /** Завершённая запись зрителя, где выбор «что дальше» не делался (нет `completionDetails`). */
  withUnchosenRecord(id: string, status: 'advanced' | 'not_advanced'): this {
    this.records.set(id, { status, unchosen: true });
    return this;
  }

  /** Модуль мира не последний в курсе: `getModulePlace` называет `NEXT_MODULE`. */
  withNextModule(): this {
    this.modulePlace = 'next';
    return this;
  }

  /** Место модуля не читается: `getModulePlace` отказывает. */
  withoutModulePlace(): this {
    this.modulePlace = 'refused';
    return this;
  }

  /** `getGroupInvite` отдаёт ссылку школы `url`; без вызова — пустой ответ. */
  withGroupInvite(url: string): this {
    this.groupInvite = url;
    return this;
  }

  /** Выбор «что дальше» отказывает этой ошибкой при любом значении. */
  withNextRefusal(error: DomainError): this {
    this.nextRefusal = error;
    return this;
  }

  /** Живая запись человека в потоке. */
  withActive(userId: string, id: string): this {
    this.active.set(userId, id);
    return this;
  }

  /** Дерево прогресса записи студента (её `uuid` — `STUDENT_RECORD`). */
  withTree(tree: NavigationTree = PROGRAM_TREE): this {
    this.tree = tree;
    return this;
  }

  /** Ответ без `progress`: запись есть, а потока, по чьему снимку он считается, нет. */
  withProgressGone(): this {
    this.progressGone = true;
    return this;
  }

  /** Поток программы: снимок `PROGRAM_SNAPSHOT`, шаги и тела — `PROGRAM_STEPS`. */
  withProgram(extra: Partial<StreamWithRights> = {}): this {
    this.program = true;
    return this.withStream(
      streamOf(1, { contentSnapshot: PROGRAM_SNAPSHOT, ...extra }),
    );
  }

  /** Чтение тела шага `n` отвечает отказом (после того, как шаг найден). */
  withRefusedStep(n: number): this {
    this.refusedSteps.add(stepId(n));
    return this;
  }

  /** Модуль потока не читается: `getModule` отказывает. */
  withoutModule(): this {
    this.moduleTitle = undefined;
    return this;
  }

  /** Кандидат на снятие `CANDIDATE_RECORD`: по умолчанию учится, профиль есть. */
  withCandidate(extra: Partial<CandidateSeed> = {}): this {
    this.candidate = { days: 7, inProgress: true, named: true, ...extra };
    return this;
  }

  /** Снятие отказывает этой ошибкой; при `NOT_STUDYING` студент перестаёт учиться. */
  withAbandonRefusal(error: DomainError): this {
    this.abandonRefusal = error;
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
    this.answerProgram(kit);
    this.answerCandidate(kit);
    this.answerEnrollment(kit);
    this.answerNextPreference(kit);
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
    kit.ucs.answer(GetUsersByIdsUcDef, (call) => {
      const ids = (call.input as { userIds: readonly string[] }).userIds;
      if (this.candidate !== undefined && ids.includes(CANDIDATE_USER)) {
        return ok(this.candidate.named ? [candidateProfile()] : []);
      }
      return ok(this.mentorKnown ? [mentorProfile()] : []);
    });
    kit.ucs.answer(GetModuleUcDef, (call) => {
      const id = (call.input as { moduleId: string }).moduleId;
      return this.moduleTitle === undefined
        ? refuse(ModuleErrors.NOT_FOUND.make({ moduleId: id }))
        : ok(moduleView(this.moduleTitle));
    });
    kit.ucs.answer(GetModulePlaceUcDef, (call) => {
      const id = (call.input as { moduleId: string }).moduleId;
      if (this.modulePlace === 'refused') {
        return refuse(ModuleErrors.NOT_FOUND.make({ moduleId: id }));
      }
      return ok({
        courseId: '00000000-0000-4000-8000-0000000a0001',
        isFirst: true,
        isLast: this.modulePlace === 'last',
        ...(this.modulePlace === 'next' ? { nextModuleId: NEXT_MODULE } : {}),
      });
    });
    kit.ucs.answer(ListScopeFactsUcDef, (call) => {
      const id = (call.input as { scopeId: string }).scopeId;
      const reviewsCount = this.reviews.get(id) ?? 0;
      return ok({ hasReviews: reviewsCount > 0, reviewsCount });
    });
    kit.ucs.answer(GetGroupInviteUcDef, () =>
      ok(this.groupInvite === undefined ? {} : { inviteUrl: this.groupInvite }),
    );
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

  /** Кандидат: чтение дней и снятие; снятие уводит запись из «учится». */
  private answerCandidate(kit: RuntimeKit): void {
    kit.ucs.answer(GetStudentInactivityUcDef, (call) => {
      const input = call.input as { studentId: string };
      if (
        this.candidate === undefined ||
        input.studentId !== CANDIDATE_RECORD
      ) {
        return refuse(StudentErrors.NOT_FOUND.make());
      }
      return ok({
        studentId: CANDIDATE_RECORD,
        userId: CANDIDATE_USER,
        inProgress: this.candidate.inProgress,
        inactiveDays: this.candidate.days,
      });
    });
    kit.ucs.answer(MarkAbandonedUcDef, () => {
      if (this.candidate === undefined) {
        return refuse(StudentErrors.NOT_FOUND.make());
      }
      if (this.abandonRefusal !== undefined) {
        if (this.abandonRefusal.code === StudentErrors.NOT_STUDYING.code) {
          this.candidate = { ...this.candidate, inProgress: false };
        }
        return refuse(this.abandonRefusal);
      }
      this.candidate = { ...this.candidate, inProgress: false };
      return ok({});
    });
  }

  private answerProgram(kit: RuntimeKit): void {
    kit.ucs.answer(GetStudentProgressUcDef, (call) => {
      const id = (call.input as { studentId: string }).studentId;
      if (this.tree === undefined || id !== STUDENT_RECORD) {
        return refuse(StudentErrors.NOT_FOUND.make());
      }
      const [userId = STUDENT, streamKey = ''] = [...this.active][0] ?? [];
      const student = this.student(userId, streamKey);
      if (this.progressGone) return ok({ student });
      return ok({ student, progress: { tree: this.tree } });
    });
    kit.ucs.answer(GetStreamLessonStepsUcDef, (call) => {
      const input = call.input as { lessonIds: readonly string[] };
      const byLesson: Record<
        string,
        { uuid: string; description: string; status: string }[]
      > = {};
      for (const item of PROGRAM_SNAPSHOT.flatMap((p) => p.lessons)) {
        if (!input.lessonIds.includes(item.lessonId)) continue;
        byLesson[item.lessonId] = item.stepIds.map((id) => {
          const n = Number(id.slice(-4));
          const seed = PROGRAM_STEPS[n];
          return {
            uuid: id,
            description: seed?.title ?? '',
            status: seed?.status ?? 'published',
          };
        });
      }
      return ok(byLesson);
    });
    kit.ucs.answer(GetStreamStepUcDef, (call) => {
      const id = (call.input as { stepId: string }).stepId;
      if (this.refusedSteps.has(id)) {
        return refuse(
          CoreErrors.ACCESS_DENIED.make({
            rule: 'canReadStep',
            denyMessage: 'Нет',
          }),
        );
      }
      const n = Number(id.slice(-4));
      return PROGRAM_STEPS[n] === undefined
        ? refuse(StepErrors.NOT_FOUND.make({ stepId: id }))
        : ok(stepView(n));
    });
  }

  /**
   * Запись: слово строго `===`; неверное — исход `wrong_key` с остатком (третье
   * запирает запись), в блокировке — отказ; успех — живая запись и сброс счёта.
   * Уход — снимает живую запись потока.
   */
  private answerEnrollment(kit: RuntimeKit): void {
    kit.ucs.answer(EnrollStudentUcDef, (call) => {
      const input = call.input as { streamId: string; enrollmentKey?: string };
      if (this.enrollRefusal !== undefined) return refuse(this.enrollRefusal);
      if (!this.streams.has(input.streamId)) {
        return refuse(
          StreamErrors.NOT_FOUND.make({ streamId: input.streamId }),
        );
      }
      const key = this.keys.get(input.streamId);
      if (key !== undefined) {
        const state = this.attemptsOf(input.streamId);
        if (state.lockedUntil !== undefined) {
          return refuse(
            StudentErrors.TOO_MANY_ATTEMPTS.make({
              lockedUntil: state.lockedUntil,
            }),
          );
        }
        if (key !== input.enrollmentKey) {
          const attemptsLeft = state.attemptsLeft - 1;
          const next: AttemptsView =
            attemptsLeft === 0
              ? { attemptsLeft, lockedUntil: LOCKED_UNTIL }
              : { attemptsLeft };
          this.attempts.set(input.streamId, next);
          return ok({ outcome: 'wrong_key' as const, ...next });
        }
      }
      this.attempts.delete(input.streamId);
      this.active.set(this.enrollee, input.streamId);
      return ok({ outcome: 'enrolled' as const, studentId: STUDENT_RECORD });
    });
    kit.ucs.answer(DropStudentUcDef, (call) => {
      const input = call.input as { streamId: string; studentId: string };
      const live = [...this.active].find(([, id]) => id === input.streamId);
      if (live === undefined || input.studentId !== STUDENT_RECORD) {
        return refuse(StudentErrors.NOT_FOUND.make());
      }
      this.active.delete(live[0]);
      return ok({});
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

  /**
   * Своя запись в потоке: запись зрителя из `withRecord`, иначе живая из
   * `withActive`, иначе пусто. Выбор «что дальше» — только запись значения:
   * правила (кто и что может выбрать) тест не пересчитывает.
   */
  private answerNextPreference(kit: RuntimeKit): void {
    kit.ucs.answer(GetStudentInStreamUcDef, (call) => {
      const id = (call.input as { streamId: string }).streamId;
      const record = this.records.get(id);
      if (record !== undefined)
        return ok({ student: this.recordView(id, record) });
      const live = [...this.active].find(([, streamKey]) => streamKey === id);
      return live === undefined
        ? ok({})
        : ok({ student: this.student(live[0], id) });
    });
    kit.ucs.answer(SetNextPreferenceUcDef, (call) => {
      const input = call.input as {
        streamId: string;
        preference: NextPreference;
      };
      if (this.nextRefusal !== undefined) return refuse(this.nextRefusal);
      const record = this.records.get(input.streamId);
      if (record === undefined) return refuse(StudentErrors.NOT_FOUND.make());
      this.records.set(input.streamId, {
        ...record,
        preference: input.preference,
      });
      return ok({ changed: record.preference !== input.preference });
    });
  }

  /** Запись зрителя как студент в ответе чтения: исход и выбор — из записи мира. */
  private recordView(id: string, record: WorldRecord) {
    const completed =
      record.status === 'advanced' || record.status === 'not_advanced';
    const live = record.status === 'enrolled' || record.status === 'active';
    const category = completed
      ? ('completed' as const)
      : live
        ? ('in_progress' as const)
        : ('abandoned' as const);
    return {
      ...this.student(this.enrollee, id),
      status: record.status,
      ...(completed && record.unchosen !== true
        ? {
            completionDetails: {
              nextPreference: record.preference ?? ('undecided' as const),
            },
          }
        : {}),
      outcome: { category, signs: [] },
      inProgress: live,
      enrolled: record.status === 'enrolled',
      passed: record.status === 'advanced',
    };
  }

  /** Попытки слова потока мира: нет записи — три попытки, блокировки нет. */
  protected attemptsOf(id: string): AttemptsView {
    return this.attempts.get(id) ?? { attemptsLeft: 3 };
  }

  private student(userId: string, id: string) {
    return {
      uuid: STUDENT_RECORD,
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

/** Аудитория программы: ментор потока, его студент, гость и посторонний. */
export type ProgramAudience = 'mentor' | 'student' | 'guest' | 'outsider';

/** Субъект каждой аудитории; посторонний учится в потоке 2, а не в потоке 1. */
export const PROGRAM_SUBJECTS: Readonly<Record<ProgramAudience, string>> = {
  mentor: MENTOR,
  student: STUDENT,
  guest: VIEWER,
  outsider: OUTSIDER,
};

/**
 * Мир программы потока 1 для аудитории: у ментора права управления, у студента
 * живая запись с деревом `PROGRAM_TREE`, гость и посторонний — без записи
 * в этом потоке. Возвращает мир — его можно донастроить до `kit()`.
 */
export const programWorld = (audience: ProgramAudience): StreamsWorld => {
  const world = new StreamsWorld().withProgram(
    audience === 'mentor' ? { canManage: true } : {},
  );
  if (audience === 'student') {
    world.withActive(STUDENT, streamId(1)).withTree();
  }
  if (audience === 'outsider') {
    world.withStream(streamOf(2)).withActive(OUTSIDER, streamId(2));
  }
  return world;
};
