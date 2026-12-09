import {
  GetStreamProgressUcDef,
  GetStudentProgressUcDef,
  type Standing,
  StreamErrors,
  type StreamProgressRow,
  type StreamProgressSummary,
  StudentErrors,
  type StudentStatus,
  type StudentView,
} from '@u7-scl/domain/stream/contract';
import {
  GetUsersByIdsUcDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import { ok } from 'dmg-core';
import type { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { refuse, StreamsWorld } from './streams-world.test-kit';

// Мир студентов потока: к миру потоков добавлены два чтения. `getStreamProgress`
// отдаёт строки и сводку в порядке, который задал тест (порядок «внимания
// ментора» — дело домена, мир его не пересчитывает), сводка считается по
// строкам. `getStudentProgress` отвечает по записи студента любого потока мира:
// запись, расчёты и карточка согласованы с положением строки; чего тест не
// задал, то взято по умолчанию. Имена — ответ `getUsersByIds` только по
// запрошенным пользователям и только тем, у кого имя задано. Чтение состава
// отвечает, чтобы его вызов был виден в журнале, а не обрывал экран. Имена
// вымышленные.

/** Прогресс по шагам или проектам без процента: процент мир считает сам. */
type Count = { readonly completed: number; readonly total: number };

/** Признак исхода записи: завершения или ухода. */
export type OutcomeSign = StudentView['outcome']['signs'][number];

/** Что отвечает `getStudentProgress`, помимо положения строки. */
export type StudentDetail = {
  /** Прогресс по шагам модуля; нет — как у строки. */
  readonly module?: Count;
  /** Прогресс по проектам модуля; нет — «1 из 4». */
  readonly projects?: Count;
  /** Текущий проект записи; нет — программа пройдена или проекта нет. */
  readonly project?: { readonly title: string } & Count;
  /** Название текущего урока; нет — урока нет. */
  readonly lesson?: string;
  /** Зачислен, поток ещё не запущен: запись `enrolled`. */
  readonly enrolled?: true;
  /** Признаки исхода записи: причина ухода и «не начинал». */
  readonly signs?: readonly OutcomeSign[];
};

/** Студент мира: положение, процент, имя и расчёты; записи и пользователя мир нумерует сам. */
export type StudentSeed = {
  readonly standing: Standing;
  readonly percent?: number;
  /** Нет — профиля у пользователя нет: `getUsersByIds` его не возвращает. */
  readonly name?: string;
  /** Номер записи и пользователя; нет — место в списке потока. */
  readonly no?: number;
  /** Часов с последней активности; нет — 0. */
  readonly hours?: number;
  /** Активности не было: часы ничего не означают. */
  readonly noActivity?: true;
  /** Причина отставания отстающего: пауза или темп ниже группы. */
  readonly lagReason?: 'pause' | 'pace';
  /** Медиана минут на шаг; нет — шагов со временем нет. */
  readonly median?: number;
  /** Преобладающая категория времени на шаг; нет — категории нет. */
  readonly category?: { readonly emoji: string; readonly name: string };
  /** Расчёты записи для `getStudentProgress`. */
  readonly detail?: StudentDetail;
};

/** Положения учащихся (в сводке — `studying`), включая ждущих итога. */
const STUDYING: readonly Standing[] = [
  'critical',
  'awaiting_outcome',
  'lagging',
  'on_track',
];

/** Статус записи по положению строки. */
const STATUS_OF: Readonly<Record<Standing, StudentStatus>> = {
  critical: 'active',
  awaiting_outcome: 'active',
  lagging: 'active',
  on_track: 'active',
  passed: 'advanced',
  not_mastered: 'not_advanced',
  unfinished: 'unfinished',
  left: 'abandoned',
};

const T0 = Date.UTC(2026, 7, 26, 10);

/** Запись студента мира по номеру (с нуля). */
export const studentRecordOf = (i: number): string =>
  `00000000-0000-4000-8000-0000000f${String(i).padStart(4, '0')}`;

/** Пользователь студента мира по номеру (с нуля). */
export const studentUserOf = (i: number): string =>
  `00000000-0000-4000-8000-00000010${String(i).padStart(4, '0')}`;

/** Запись профиля студента мира по номеру: так её отдаёт `getUsersByIds`. */
export const studentProfileOf = (i: number, name: string): UserView => ({
  uuid: studentUserOf(i),
  name,
  telegramId: 5_000_000_000 + i,
  roles: ['GUEST'],
  createdAt: 0,
  updatedAt: 0,
  version: 1,
});

/** `count` студентов в одном положении: имена «Студент 1…», проценты 50. */
export const students = (
  count: number,
  standing: Standing = 'on_track',
): readonly StudentSeed[] =>
  Array.from({ length: count }, (_, i) => ({
    standing,
    percent: 50,
    name: `Студент ${i + 1}`,
  }));

/** Сводка по положениям, как её считает домен: `awaitingOutcome` — часть `studying`. */
const summaryOf = (seeds: readonly StudentSeed[]): StreamProgressSummary => {
  const count = (standings: readonly Standing[]) =>
    seeds.filter((seed) => standings.includes(seed.standing)).length;
  return {
    total: seeds.length,
    studying: count(STUDYING),
    left: count(['left']),
    passed: count(['passed']),
    notMastered: count(['not_mastered']),
    unfinished: count(['unfinished']),
    awaitingOutcome: count(['awaiting_outcome']),
  };
};

/** Прогресс с процентом, как его отдаёт домен. */
const progressOf = ({ completed, total }: Count) => ({
  completed,
  total,
  percent: total === 0 ? 0 : Math.round((completed / total) * 100),
});

/** Запись студента потока мира: положение строки, расчёты — в `getStudentProgress`. */
type Entry = {
  readonly streamId: string;
  readonly index: number;
  readonly no: number;
  readonly seed: StudentSeed;
};

export class StudentsWorld extends StreamsWorld {
  readonly seeds = new Map<string, readonly StudentSeed[]>();
  /** Первый номер записей потока: у потоков мира номера не пересекаются. */
  private readonly from = new Map<string, number>();
  /** `getStudentProgress` отвечает записью без расчётов по снимку потока. */
  private withoutCalc = false;

  /**
   * Студенты потока `streamId` в порядке ответа `getStreamProgress`; записи
   * нумеруются с `from` (по умолчанию с нуля), если у семени нет своего `no`.
   */
  withStudents(
    streamId: string,
    seeds: readonly StudentSeed[],
    from = 0,
  ): this {
    this.seeds.set(streamId, seeds);
    this.from.set(streamId, from);
    return this;
  }

  /** Расчётов по снимку потока нет: `getStudentProgress` отдаёт одну запись. */
  withoutProgressCalc(): this {
    this.withoutCalc = true;
    return this;
  }

  /** Сводка по студентам потока мира — как её отдаст домен. */
  summaryFor(streamId: string): StreamProgressSummary {
    return summaryOf(this.seeds.get(streamId) ?? []);
  }

  override kit(): RuntimeKit {
    const kit = super.kit();
    kit.ucs.answer(GetStreamProgressUcDef, (call) => {
      const { streamId } = call.input as { streamId: string };
      if (!this.streams.has(streamId)) {
        return refuse(StreamErrors.NOT_FOUND.make({ streamId }));
      }
      return ok({
        summary: this.summaryFor(streamId),
        students: this.entriesOf(streamId).map((entry) => this.row(entry)),
      });
    });
    kit.ucs.answer(GetUsersByIdsUcDef, (call) => {
      const { userIds } = call.input as { userIds: readonly string[] };
      const named = this.entries().flatMap(({ seed, no }) =>
        seed.name !== undefined && userIds.includes(studentUserOf(no))
          ? [studentProfileOf(no, seed.name)]
          : [],
      );
      return ok([...named, ...this.requestProfiles(userIds)]);
    });
    kit.ucs.answer(GetStudentProgressUcDef, (call) => {
      const { studentId } = call.input as { studentId: string };
      const entry = this.entries().find(
        (item) => studentRecordOf(item.no) === studentId,
      );
      if (entry === undefined) return refuse(StudentErrors.NOT_FOUND.make());
      const student = this.recordOf(entry);
      return ok(
        this.withoutCalc
          ? { student }
          : { student, progress: this.calc(entry) },
      );
    });
    return kit;
  }

  private entries(): readonly Entry[] {
    return [...this.seeds.keys()].flatMap((id) => this.entriesOf(id));
  }

  private entriesOf(streamId: string): readonly Entry[] {
    const from = this.from.get(streamId) ?? 0;
    return (this.seeds.get(streamId) ?? []).map((seed, index) => ({
      streamId,
      index,
      no: seed.no ?? from + index,
      seed,
    }));
  }

  private lagLevelOf(seed: StudentSeed): 'critical' | 'lagging' | 'on_track' {
    if (seed.standing === 'critical') return 'critical';
    return seed.standing === 'lagging' ? 'lagging' : 'on_track';
  }

  private row({ no, seed }: Entry): StreamProgressRow {
    const percent = seed.percent ?? 50;
    return {
      studentId: studentRecordOf(no),
      userId: studentUserOf(no),
      standing: seed.standing,
      progress: { completed: percent, total: 100, percent },
      lag: {
        lagLevel: this.lagLevelOf(seed),
        hoursSinceLastActivity: seed.hours ?? 0,
        hasActivity: seed.noActivity !== true,
        ...(seed.lagReason === undefined ? {} : { lagReason: seed.lagReason }),
      },
      ...(seed.median === undefined ? {} : { medianTimeMinutes: seed.median }),
      ...(seed.category === undefined
        ? {}
        : { dominantCategory: { ...seed.category, count: 1 } }),
    };
  }

  /** Запись студента: статус по положению строки, признаки — из расчётов. */
  private recordOf({ no, streamId, seed }: Entry) {
    const status: StudentStatus =
      seed.detail?.enrolled === true ? 'enrolled' : STATUS_OF[seed.standing];
    const live = status === 'enrolled' || status === 'active';
    return {
      uuid: studentRecordOf(no),
      streamId,
      userId: studentUserOf(no),
      enrolledAt: T0,
      status,
      currentStepId: '00000000-0000-4000-8000-0000000e0002',
      steps: [],
      createdAt: T0,
      updatedAt: T0,
      version: 1,
      session: {},
      outcome: {
        category: live
          ? ('in_progress' as const)
          : status === 'abandoned'
            ? ('abandoned' as const)
            : ('completed' as const),
        signs: [...(seed.detail?.signs ?? [])],
      },
      inProgress: live,
      enrolled: status === 'enrolled',
      neverStarted: false,
      passed: status === 'advanced',
    };
  }

  /** Расчёты по снимку потока: модуль, проекты, карточка; «ждёт итога» — по положению строки. */
  private calc({ seed }: Entry) {
    const detail = seed.detail ?? {};
    const percent = seed.percent ?? 50;
    const module = progressOf(
      detail.module ?? { completed: percent, total: 100 },
    );
    const category =
      seed.category === undefined ? [] : [{ ...seed.category, count: 1 }];
    return {
      module,
      projects: progressOf(detail.projects ?? { completed: 1, total: 4 }),
      awaitsOutcome: seed.standing === 'awaiting_outcome',
      card: {
        moduleProgress: module,
        ...(detail.project === undefined
          ? {}
          : {
              currentProject: {
                title: detail.project.title,
                progress: progressOf(detail.project),
              },
            }),
        ...(detail.lesson === undefined
          ? {}
          : { currentLesson: { title: detail.lesson } }),
        medianTimeMinutes: seed.median ?? null,
        timeCategories: category,
        hoursSinceLastActivity: seed.hours ?? 0,
        lagLevel: this.lagLevelOf(seed),
        ...(seed.lagReason === undefined ? {} : { lagReason: seed.lagReason }),
        hasActivity: seed.noActivity !== true,
        sessions: { count: 0, unclosedPercent: null },
      },
      tree: { projects: [] },
    };
  }
}
