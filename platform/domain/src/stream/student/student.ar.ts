import {
  Aggregate,
  AggregateDef,
  type ErrorOf,
  type ErrorsOf,
  type EventsOf,
  F,
  ok,
  type RejectOf,
  type Result,
  type Timestamp,
} from 'dmg-core';
import * as v from 'valibot';
import { StudentErrors } from './student.errors';
import { StudentEvents } from './student.events';
import { type StudentNoticeKind, StudentState } from './student.state';
import {
  NOTICE_EVERY_DAYS,
  type OutcomeCategory,
  OutcomeCategoryVo,
  type OutcomeSign,
  OutcomeSignVo,
  REMOVE_AFTER_DAYS,
  WARN_AFTER_DAYS,
} from './student.types';

const {
  NOT_ENROLLED,
  NOT_STUDYING,
  NOT_COMPLETABLE,
  NOT_COMPLETED,
  NEXT_NOT_ALLOWED,
  STEP_ALREADY_ISSUED,
  STEP_NOT_ISSUED,
} = StudentErrors;

export const StudentArDef = AggregateDef.define({
  name: 'student',
  label: 'Студент',
  description:
    'Участие пользователя в потоке: зачисление, прохождение шагов модуля и исход (завершил или ушёл).',
  state: StudentState,
  statuses: {
    enrolled: { label: 'Зачислен' },
    active: { label: 'Учится' },
    abandoned: { label: 'Ушёл' },
    advanced: { label: 'Прошёл' },
    not_advanced: { label: 'Не прошёл' },
  },
  transitions: {
    activate: {
      from: ['enrolled'],
      to: 'active',
      rejects: {
        active: NOT_ENROLLED,
        abandoned: NOT_ENROLLED,
        advanced: NOT_ENROLLED,
        not_advanced: NOT_ENROLLED,
      },
    },
    drop: {
      from: ['enrolled', 'active'],
      to: 'abandoned',
      rejects: {
        abandoned: NOT_STUDYING,
        advanced: NOT_STUDYING,
        not_advanced: NOT_STUDYING,
      },
    },
    abandon: {
      from: ['enrolled', 'active'],
      to: 'abandoned',
      rejects: {
        abandoned: NOT_STUDYING,
        advanced: NOT_STUDYING,
        not_advanced: NOT_STUDYING,
      },
    },
    advance: {
      from: ['active', 'advanced', 'not_advanced'],
      to: 'advanced',
      rejects: { enrolled: NOT_COMPLETABLE, abandoned: NOT_COMPLETABLE },
    },
    notAdvance: {
      from: ['active', 'advanced', 'not_advanced'],
      to: 'not_advanced',
      rejects: { enrolled: NOT_COMPLETABLE, abandoned: NOT_COMPLETABLE },
    },
  },
  events: StudentEvents,
  errors: StudentErrors,
});

export type StudentError = ErrorsOf<typeof StudentArDef>;
type StudentEvent = EventsOf<typeof StudentArDef>;
/** Пожелание выпускника о следующем шаге обучения. */
type NextPreference = NonNullable<
  StudentState['completionDetails']
>['nextPreference'];

/**
 * Студент наружу: state без маркеров уведомлений плюс ответы вопросов агрегата.
 * Клиенты не разбирают `status` сами.
 */
export const StudentView = v.pipe(
  v.object({
    ...v.omit(StudentState, ['notices', 'alumniReview']).entries,
    outcome: v.pipe(
      v.object({
        category: OutcomeCategoryVo,
        signs: v.pipe(
          v.array(OutcomeSignVo),
          v.description('Признаки исхода: завершения или ухода'),
        ),
      }),
      v.description('Категория и признаки исхода студента'),
    ),
    inProgress: F.boolean('студент учится или только зачислен'),
    enrolled: F.boolean('студент зачислен и ещё не начал учиться'),
    neverStarted: F.boolean('выбывший студент не завершил ни одного шага'),
    passed: F.boolean('студент прошёл модуль (advanced)'),
  }),
  v.description('Студент потока: запись, исход и ответы вопросов агрегата'),
);

export type StudentView = v.InferOutput<typeof StudentView>;

/** Вход зачисления: идентификаторы, шаг `firstStepId` — первый шаг потока. */
export type EnrollStudent = {
  readonly uuid: string;
  readonly streamId: string;
  readonly userId: string;
  readonly moduleId: string;
  readonly firstStepId: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * Агрегат Student — запись пользователя на потоке: выдача и завершение шагов,
 * исход и уведомления о бездействии.
 *
 * Жизненный цикл — в `StudentArDef.transitions`. Правила зачисления,
 * затрагивающие поток и другие записи пользователя, — `StudentRules` (D-40).
 */
export class StudentAr extends Aggregate<typeof StudentArDef, StudentView> {
  private constructor(state: StudentState, events?: readonly StudentEvent[]) {
    super(StudentArDef, state, events);
  }

  /** Зачисление: студент `enrolled`, шагов нет, текущий — первый; событие `enrolled`. */
  static enroll(input: EnrollStudent, at: Timestamp): Result<StudentAr, never> {
    const { uuid, streamId, userId, moduleId, firstStepId } = input;
    const state: StudentState = {
      ...StudentAr.newState(uuid, at),
      streamId,
      userId,
      enrolledAt: at,
      status: 'enrolled',
      currentStepId: firstStepId,
      steps: [],
    };
    const enrolled = StudentEvents.enrolled.make({
      studentId: uuid,
      userId,
      streamId,
      moduleId,
    });
    return ok(new StudentAr(state, [enrolled]));
  }

  /** Восстановление из хранилища — запись разобрана `StudentArDef.state`. */
  static restore(snapshot: StudentState): StudentAr {
    return new StudentAr(snapshot);
  }

  // ── Вопросы ──

  /** Принадлежит ли запись пользователю. */
  isOwnedBy(userId: string): boolean {
    return this.state.userId === userId;
  }

  /** Относится ли запись к потоку. */
  belongsToStream(streamId: string): boolean {
    return this.state.streamId === streamId;
  }

  /**
   * Категория исхода: завершил / забросил / учится. Единственная точка
   * знания «статус → категория».
   */
  outcomeCategory(): OutcomeCategory {
    switch (this.state.status) {
      case 'advanced':
      case 'not_advanced':
        return 'completed';
      case 'abandoned':
        return 'abandoned';
      case 'enrolled':
      case 'active':
        return 'in_progress';
    }
  }

  /** Запись «живая»: учится или только зачислен. */
  isInProgress(): boolean {
    return this.outcomeCategory() === 'in_progress';
  }

  /** Зачислен и ещё не начал учиться. */
  isEnrolled(): boolean {
    return this.state.status === 'enrolled';
  }

  /** Судьба разрешена: завершил или ушёл (инвариант завершения потока). */
  isTerminal(): boolean {
    return !this.isInProgress();
  }

  /** Прошёл модуль (`advanced`) — основание записи на следующий; `not_advanced` не «прошёл». */
  isPassed(): boolean {
    return this.state.status === 'advanced';
  }

  /** Запись завершена (`advanced` или `not_advanced`) — выпускник потока. */
  isGraduate(): boolean {
    return this.outcomeCategory() === 'completed';
  }

  /**
   * Держит ли запись основание выпускника: завершена и организатор не
   * убрал её при пересмотре. Смысл `isGraduate()` не меняется: «убрано» — про
   * группу, а не про исход учёбы.
   */
  holdsAlumniBasis(): boolean {
    return this.isGraduate() && this.state.alumniReview?.decision !== 'removed';
  }

  /**
   * Хочет продолжить занятия: запись держит основание выпускника и
   * выбор «дальше» или «повторить». «Дальше» бывает только у `advanced` — это
   * решает `choosePreference`, вопрос читает уже записанное.
   */
  wantsToContinue(): boolean {
    const preference = this.state.completionDetails?.nextPreference;
    return (
      this.holdsAlumniBasis() &&
      (preference === 'wants_next' || preference === 'wants_repeat')
    );
  }

  /**
   * Момент выпуска: `completedAt` записи; у записей до появления поля —
   * `updatedAt`. Незавершённая запись — `undefined`.
   */
  graduatedAt(): Timestamp | undefined {
    if (!this.isGraduate()) return undefined;
    return this.state.completedAt ?? this.state.updatedAt;
  }

  /**
   * Точка отсчёта срока пересмотра: выпуск или последнее «оставить»,
   * что позже. Запись без основания — `undefined`.
   */
  reviewAnchor(): Timestamp | undefined {
    if (!this.holdsAlumniBasis()) return undefined;
    const graduated = this.graduatedAt();
    const review = this.state.alumniReview;
    if (graduated === undefined) return undefined;
    return review?.decision === 'kept'
      ? Math.max(graduated, review.at)
      : graduated;
  }

  /** Шаг, на котором студент сейчас. */
  currentStepId(): string {
    return this.state.currentStepId;
  }

  /** Шаг уже выдан студенту (выдан или завершён). */
  hasIssued(stepId: string): boolean {
    return this.state.steps.some((step) => step.stepId === stepId);
  }

  /** Шаг уже завершён студентом. */
  hasCompleted(stepId: string): boolean {
    return this.state.steps.some(
      (step) => step.stepId === stepId && step.status === 'completed',
    );
  }

  /** Студенту не выдан ни один шаг (статус не важен). */
  hasNoSteps(): boolean {
    return this.state.steps.length === 0;
  }

  /** Выбывший без единого завершённого им самим шага (зачёт синхронизацией не в счёт). */
  neverStarted(): boolean {
    return (
      this.outcomeCategory() === 'abandoned' &&
      !this.ownSteps().some((step) => step.status === 'completed')
    );
  }

  /**
   * Признаки исхода: завершения — для завершивших, ухода — для выбывших.
   * «Не начал» сочетается с причиной ухода.
   */
  outcomeSigns(): OutcomeSign[] {
    switch (this.outcomeCategory()) {
      case 'completed':
        return [this.state.status === 'advanced' ? 'passed' : 'not_passed'];
      case 'abandoned': {
        // Legacy-запись abandoned без abandonDetails — без признака причины
        const cause = this.state.abandonDetails?.cause;
        const signs: OutcomeSign[] = [];
        if (this.neverStarted()) signs.push('never_started');
        if (cause === 'voluntary') signs.push('left_voluntarily');
        else if (cause === 'by_mentor' || cause === 'inactivity') {
          signs.push('removed_by_mentor');
        }
        return signs;
      }
      case 'in_progress':
        return [];
    }
  }

  /**
   * Время последней активности: максимум по шагам из `completedAt`,
   * иначе `issuedAt`; зачтённые синхронизацией — не активность.
   * `undefined` — своих шагов нет.
   */
  lastActivityAt(): Timestamp | undefined {
    let latest: Timestamp | undefined;
    for (const step of this.ownSteps()) {
      const at = step.completedAt ?? step.issuedAt;
      if (latest === undefined || at > latest) latest = at;
    }
    return latest;
  }

  /**
   * Пора ли уведомить о бездействии: студент учится и пришло время хотя бы
   * одного уведомления — студенту или ментору.
   */
  needsInactivityNotice(at: Timestamp): boolean {
    const due = this.dueNotices(at);
    return due.student || due.mentor;
  }

  /** Состояние наружу: state без `notices` и `alumniReview` и ответы вопросов. */
  override view(): StudentView {
    const {
      notices: _,
      alumniReview: __,
      ...rest
    } = structuredClone(this.state);
    return {
      ...rest,
      outcome: {
        category: this.outcomeCategory(),
        signs: this.outcomeSigns(),
      },
      inProgress: this.isInProgress(),
      enrolled: this.isEnrolled(),
      neverStarted: this.neverStarted(),
      passed: this.isPassed(),
    };
  }

  // ── Переходы ──

  /** Активация: зачислен → учится; сбрасывает цепочку уведомлений о бездействии. */
  activate(
    at: Timestamp,
  ): Result<void, RejectOf<typeof StudentArDef, 'activate'>> {
    return this.transition('activate', at, (draft) => {
      draft.notices = [];
      return ok();
    });
  }

  /** Самовыход из учёбы: зачислен | учится → ушёл `{ self, voluntary }`; событие `abandoned`. */
  drop(at: Timestamp): Result<void, RejectOf<typeof StudentArDef, 'drop'>> {
    return this.transition('drop', at, (draft, emit) => {
      draft.abandonDetails = { who: 'self', cause: 'voluntary' };
      emit(
        StudentEvents.abandoned.make({
          ...this.ref(),
          who: 'self',
          cause: 'voluntary',
        }),
      );
      return ok();
    });
  }

  /** Снятие с учёбы: зачислен | учится → ушёл `{ mentor, cause }`; событие `abandoned`. */
  markAbandoned(
    cause: 'inactivity' | 'by_mentor',
    at: Timestamp,
  ): Result<void, RejectOf<typeof StudentArDef, 'abandon'>> {
    return this.transition('abandon', at, (draft, emit) => {
      draft.abandonDetails = { who: 'mentor', cause };
      emit(
        StudentEvents.abandoned.make({
          ...this.ref(),
          who: 'mentor',
          cause,
        }),
      );
      return ok();
    });
  }

  /**
   * Исход модуля: учится | уже завершил → прошёл или не прошёл (исход можно
   * сменить); `nextPreference` сбрасывается в `undecided`; событие `completed`.
   */
  complete(
    outcome: 'advanced' | 'not_advanced',
    moduleId: string,
    at: Timestamp,
  ): Result<void, RejectOf<typeof StudentArDef, 'advance' | 'notAdvance'>> {
    const op = outcome === 'advanced' ? 'advance' : 'notAdvance';
    return this.transition(op, at, (draft, emit) => {
      draft.completionDetails = { nextPreference: 'undecided' };
      draft.completedAt = at;
      emit(StudentEvents.completed.make({ ...this.ref(), moduleId, outcome }));
      return ok();
    });
  }

  /**
   * Выбор «что дальше»: только у завершённой записи (`NOT_COMPLETED`),
   * «дальше» — только у прошедшего (`NEXT_NOT_ALLOWED`). Тот же выбор —
   * `unchanged` без записи, версии и события; иначе — запись и событие
   * `nextPreferenceChosen` с модулем потока `moduleId` (его читают пересчёт
   * оснований группы и желания: модуль записи не хранит — его даёт поток,
   * как в `complete`).
   */
  choosePreference(
    preference: NextPreference,
    moduleId: string,
    at: Timestamp,
  ): Result<
    'changed' | 'unchanged',
    ErrorOf<typeof NOT_COMPLETED> | ErrorOf<typeof NEXT_NOT_ALLOWED>
  > {
    if (!this.isGraduate()) return NOT_COMPLETED.err();
    // Завершённая запись без `isPassed()` — `not_advanced`
    if (!this.isPassed() && preference === 'wants_next') {
      return NEXT_NOT_ALLOWED.err();
    }
    // Запись без completionDetails (старые данные, D-36) читается как «не решил»
    const current = this.state.completionDetails?.nextPreference ?? 'undecided';
    if (current === preference) return ok('unchanged');
    return this.changeRecord(at, (draft, emit) => {
      draft.completionDetails = { nextPreference: preference };
      emit(
        StudentEvents.nextPreferenceChosen.make({
          ...this.ref(),
          moduleId,
          preference,
        }),
      );
      return ok('changed');
    });
  }

  /**
   * Уход из группы студентов школы: событие `leftGroup` через `change` —
   * версия и `updatedAt` растут, статус записи не меняется. Живую запись
   * выбирает вызывающий (`SchoolStudentDqs`).
   */
  noteLeftGroup(at: Timestamp): Result<void, never> {
    return this.changeRecord(at, (_draft, emit) => {
      emit(StudentEvents.leftGroup.make(this.ref()));
      return ok();
    });
  }

  /**
   * «Оставить» при пересмотре выпускников: запись держит основание —
   * решение `kept` с моментом `at`, срок пересмотра считается от него.
   * События нет. Запись без основания (не завершена или уже убрана) —
   * `unchanged` без записи.
   */
  keepInGroup(at: Timestamp): Result<'kept' | 'unchanged', never> {
    if (!this.holdsAlumniBasis()) return ok('unchanged');
    return this.changeRecord(at, (draft) => {
      draft.alumniReview = { decision: 'kept', at };
      return ok('kept');
    });
  }

  /**
   * «Убрать» при пересмотре выпускников: запись держит основание —
   * решение `removed` с моментом `at` и событие `alumniRemoved` (по нему —
   * исключение из группы). Повтор и запись без основания — `unchanged`:
   * «убрано» окончательно для этой записи.
   */
  removeFromGroup(at: Timestamp): Result<'removed' | 'unchanged', never> {
    if (!this.holdsAlumniBasis()) return ok('unchanged');
    return this.changeRecord(at, (draft, emit) => {
      draft.alumniReview = { decision: 'removed', at };
      emit(StudentEvents.alumniRemoved.make(this.ref()));
      return ok('removed');
    });
  }

  /** Выдача шага: запись `issued`, шаг становится текущим. Повторная выдача — отказ. */
  issueStep(
    stepId: string,
    at: Timestamp,
  ): Result<void, ErrorOf<typeof STEP_ALREADY_ISSUED>> {
    if (this.hasIssued(stepId)) return STEP_ALREADY_ISSUED.err();
    return this.change(at, (draft) => {
      draft.steps.push({ stepId, status: 'issued', issuedAt: at });
      draft.currentStepId = stepId;
      return ok();
    });
  }

  /**
   * Завершение шага и выдача следующего (если он ещё не выдан).
   * Повтор завершённого шага — `already_completed` без изменений; следующего
   * шага нет — `finished`. Возобновление учёбы сбрасывает уведомления.
   */
  completeStep(
    stepId: string,
    nextStepId: string | undefined,
    at: Timestamp,
  ): Result<
    'completed' | 'already_completed' | 'finished',
    ErrorOf<typeof STEP_NOT_ISSUED>
  > {
    const record = this.state.steps.find((step) => step.stepId === stepId);
    if (record === undefined) return STEP_NOT_ISSUED.err();
    if (record.status === 'completed') return ok('already_completed');
    return this.change(at, (draft) => {
      const target = draft.steps.find((step) => step.stepId === stepId);
      if (target === undefined) return STEP_NOT_ISSUED.err();
      target.status = 'completed';
      target.completedAt = at;
      draft.notices = [];
      if (nextStepId === undefined) return ok('finished');
      if (!draft.steps.some((step) => step.stepId === nextStepId)) {
        draft.steps.push({
          stepId: nextStepId,
          status: 'issued',
          issuedAt: at,
        });
        draft.currentStepId = nextStepId;
      }
      return ok('completed');
    });
  }

  /**
   * Зачёт шага синхронизацией контента (F-80): запись становится
   * `completed` с пометкой `content_sync` (нет записи — создаётся). Текущий
   * шаг, уведомления и события не меняются; завершённый — `already_credited`.
   */
  creditStep(
    stepId: string,
    at: Timestamp,
  ): Result<'credited' | 'already_credited', never> {
    if (this.hasCompleted(stepId)) return ok('already_credited');
    return this.change(at, (draft) => {
      const target = draft.steps.find((step) => step.stepId === stepId);
      if (target === undefined) {
        draft.steps.push({
          stepId,
          status: 'completed',
          issuedAt: at,
          completedAt: at,
          completionSource: 'content_sync',
        });
      } else {
        target.status = 'completed';
        target.completedAt = at;
        target.completionSource = 'content_sync';
      }
      return ok('credited');
    });
  }

  /**
   * Уведомления о бездействии: студенту с 5-го дня, ментору с 7-го, затем
   * каждые 2 дня (цепочки независимы). Ставит маркеры с временем до минуты и
   * публикует `inactivityWarning` / `inactivityRemoveCandidate`; `wasWarned` —
   * был ли маркер студента до этого прогона. Нечего слать — без изменений.
   */
  noticeInactivity(at: Timestamp): Result<void, never> {
    const due = this.dueNotices(at);
    if (!due.student && !due.mentor) return ok();
    const wasWarned =
      this.lastNoticeAt('inactivity_warn_student') !== undefined;
    const sentAt = Math.floor(at / MINUTE_MS) * MINUTE_MS;
    return this.change(at, (draft, emit) => {
      const sent: StudentNoticeKind[] = [];
      if (due.student) sent.push('inactivity_warn_student');
      if (due.mentor) sent.push('inactivity_warn_mentor');
      // Последняя запись по виду единственная значимая: историю не копим
      draft.notices = [
        ...(draft.notices ?? []).filter((n) => !sent.includes(n.kind)),
        ...sent.map((kind) => ({ kind, sentAt })),
      ];
      const ids = this.ref();
      if (due.student) {
        emit(StudentEvents.inactivityWarning.make({ ...ids, days: due.days }));
      }
      if (due.mentor) {
        emit(
          StudentEvents.inactivityRemoveCandidate.make({
            ...ids,
            days: due.days,
            wasWarned,
          }),
        );
      }
      return ok();
    });
  }

  // ── Служебное ──

  private ref(): { studentId: string; userId: string; streamId: string } {
    return {
      studentId: this.state.uuid,
      userId: this.state.userId,
      streamId: this.state.streamId,
    };
  }

  /**
   * `change` для записей, которыми трогают выпускника: у завершённой записи
   * без `completedAt` (до появления поля) момент выпуска фиксируется прежним
   * `updatedAt` — иначе запись сдвинула бы `graduatedAt` и срок пересмотра.
   */
  private changeRecord<R extends Result<unknown, unknown>>(
    at: Timestamp,
    apply: (draft: StudentState, emit: (event: StudentEvent) => void) => R,
  ): R {
    const graduatedAt = this.graduatedAt();
    return this.change(at, (draft, emit) => {
      if (draft.completedAt === undefined && graduatedAt !== undefined) {
        draft.completedAt = graduatedAt;
      }
      return apply(draft, emit);
    });
  }

  /** Записи шагов без зачтённых синхронизацией: работа самого студента. */
  private ownSteps(): StudentState['steps'] {
    return this.state.steps.filter(
      (step) => step.completionSource === undefined,
    );
  }

  private lastNoticeAt(kind: StudentNoticeKind): Timestamp | undefined {
    return this.state.notices?.find((n) => n.kind === kind)?.sentAt;
  }

  /**
   * Полных дней без активности на момент `at`: от последней работы студента
   * (шаг, без учёта зачтённого синхронизацией), без шагов — от зачисления.
   * Читают Job бездействия и `getStudentInactivity` — одно вычисление на всех.
   */
  inactiveDays(at: Timestamp): number {
    const from = this.lastActivityAt() ?? this.state.enrolledAt;
    return Math.floor((at - from) / DAY_MS);
  }

  /** Настало ли время уведомления вида `kind`: маркера нет или прошло ≥ периода. */
  private noticeDue(kind: StudentNoticeKind, at: Timestamp): boolean {
    const last = this.lastNoticeAt(kind);
    return (
      last === undefined ||
      Math.floor((at - last) / DAY_MS) >= NOTICE_EVERY_DAYS
    );
  }

  private dueNotices(at: Timestamp): {
    days: number;
    student: boolean;
    mentor: boolean;
  } {
    const days = this.inactiveDays(at);
    const studying = this.isInProgress() && days >= WARN_AFTER_DAYS;
    return {
      days,
      student: studying && this.noticeDue('inactivity_warn_student', at),
      mentor:
        studying &&
        days >= REMOVE_AFTER_DAYS &&
        this.noticeDue('inactivity_warn_mentor', at),
    };
  }
}
