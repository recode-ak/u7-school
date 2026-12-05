import { F, type Timestamp } from 'dmg-core';
import * as v from 'valibot';
import { DurationSample } from './duration-sample';
import {
  STUDY_SESSION_CLOSERS,
  type StudentState,
  type StudySession,
  type StudySessionClosedBy,
} from './student.state';
import {
  MINUTE_MS,
  RECONSTRUCTED_START_MINUTES,
  SESSION_IDLE_MINUTES,
  SESSION_REMINDERS_MINUTES_LEFT,
  SESSION_RETURN_WINDOW_MINUTES,
  type SessionSpan,
  type SessionStats,
  type SessionSummary,
} from './student.types';

/** Блок занятия во view студента: открытое, последнее закрытое и окно возврата. */
export const StudySessionViewVo = v.pipe(
  v.object({
    open: v.optional(
      v.pipe(
        v.object({
          startedAt: F.timestamp('начала занятия'),
          lastActionAt: F.timestamp('последнего действия в занятии'),
          idleMinutes: F.int('Минут без действий до автозакрытия'),
        }),
        v.description('Открытое занятие живой записи'),
      ),
    ),
    last: v.optional(
      v.pipe(
        v.object({
          startedAt: F.timestamp('начала занятия'),
          endedAt: F.timestamp('окончания занятия'),
          closedBy: F.picklist(STUDY_SESSION_CLOSERS, 'Кто закрыл занятие'),
          returned: F.boolean('занятие возвращалось после автозакрытия'),
          durationMinutes: F.int('Полных минут занятия'),
          steps: F.int('Шагов, отмеченных студентом в занятии'),
          idleMinutes: F.int('Снимок таймера занятия'),
        }),
        v.description('Последнее закрытое занятие с итогом'),
      ),
    ),
    returnableUntil: v.optional(
      F.timestamp('до которого последнее занятие можно вернуть'),
    ),
  }),
  v.description('Занятие студента: открытое, последнее закрытое, возврат'),
);
export type StudySessionView = v.InferOutput<typeof StudySessionViewVo>;

/**
 * Что сделать с открытым занятием на прогоне: закрыть по таймеру (новое
 * значение занятия и окно возврата) или напомнить (занятие с новой отметкой).
 */
export type SessionTick =
  | {
      readonly kind: 'timeout';
      readonly session: StudySession;
      readonly returnableUntil: Timestamp;
    }
  | {
      readonly kind: 'reminder';
      readonly session: StudySession;
      readonly minutesLeft: number;
    };

/**
 * Занятия записи — вопросы о последнем занятии, таймере, итоге и окне
 * возврата. Неизменяем: `last`/`open`/`live` отдают ссылки на занятия
 * состояния — их не меняют. Новое значение занятия дают `touched`,
 * `closed`, `reopened`, новый список — `replacingLast`/`appending`;
 * записывает список `StudentAr`. Открытым бывает только последнее занятие;
 * «живое» — открытое с неистёкшим таймером.
 */
export class StudySessionLog {
  private constructor(
    private readonly sessions: readonly StudySession[],
    private readonly steps: StudentState['steps'],
    private readonly enrolledAt: Timestamp,
  ) {}

  /** Занятия и шаги записи; запись без занятий (D-36) — пустой журнал. */
  static of(
    state: Pick<StudentState, 'studySessions' | 'steps' | 'enrolledAt'>,
  ): StudySessionLog {
    return new StudySessionLog(
      state.studySessions ?? [],
      state.steps,
      state.enrolledAt,
    );
  }

  // ── Вопросы ──

  /** Последнее занятие (открытое или закрытое). */
  last(): StudySession | undefined {
    return this.sessions.at(-1);
  }

  /** Открытое занятие — последнее, если у него нет `endedAt`; таймер не важен. */
  open(): StudySession | undefined {
    const last = this.last();
    return last?.endedAt === undefined ? last : undefined;
  }

  /** Живое занятие в момент `at`: открытое и таймер ещё не истёк. */
  live(at: Timestamp): StudySession | undefined {
    const open = this.open();
    return open !== undefined && !this.expired(open, at) ? open : undefined;
  }

  /**
   * Последнее занятие на момент `at`: открытое с истёкшим таймером (Job
   * ещё не закрыл) — как закрытое по таймеру (`closed`).
   */
  settledLast(at: Timestamp): StudySession | undefined {
    const last = this.last();
    if (last === undefined || last.endedAt !== undefined) return last;
    return this.expired(last, at) ? this.closed(last, 'timeout', at) : last;
  }

  /** Последнее действие по всем занятиям; занятий нет — `undefined`. */
  lastActionAt(): Timestamp | undefined {
    let latest: Timestamp | undefined;
    for (const session of this.sessions) {
      if (latest === undefined || session.lastActionAt > latest) {
        latest = session.lastActionAt;
      }
    }
    return latest;
  }

  /**
   * Итог занятия: длительность в полных минутах и шаги, отмеченные самим
   * студентом в отрезке `[startedAt, endedAt]` (открытое — до последнего
   * действия); зачтённые синхронизацией не в счёт.
   */
  summary(session: StudySession): SessionSummary {
    const endedAt = session.endedAt ?? session.lastActionAt;
    const steps = this.steps.filter(
      (step) =>
        step.completionSource === undefined &&
        step.completedAt !== undefined &&
        step.completedAt >= session.startedAt &&
        step.completedAt <= endedAt,
    ).length;
    return {
      startedAt: session.startedAt,
      endedAt,
      durationMinutes: Math.floor((endedAt - session.startedAt) / MINUTE_MS),
      steps,
    };
  }

  /**
   * Время внутри занятий на отрезке `[from, to]` (мс): сумма пересечений с
   * `[startedAt, endedAt ?? lastActionAt]`, границы включительно;
   * `undefined` — конец отрезка вне всех занятий (работы в занятиях не было)
   * или отрезок вывернут (`from` позже `to` — как прежний `durationOf`).
   */
  timeIn(from: Timestamp, to: Timestamp): number | undefined {
    if (from > to) return undefined;
    let inside = false;
    let total = 0;
    for (const session of this.sessions) {
      const start = session.startedAt;
      const end = session.endedAt ?? session.lastActionAt;
      if (to >= start && to <= end) inside = true;
      total += Math.max(0, Math.min(to, end) - Math.max(from, start));
    }
    return inside ? total : undefined;
  }

  /**
   * Границы занятий записи: начало первого и конец последнего (открытое — по
   * последнему действию); занятий нет — `undefined`.
   */
  span(): SessionSpan | undefined {
    const first = this.sessions[0];
    const last = this.last();
    if (first === undefined || last === undefined) return undefined;
    return {
      firstStartedAt: first.startedAt,
      lastEndedAt: last.endedAt ?? last.lastActionAt,
    };
  }

  /**
   * Число занятий записи и доля незакрытых (Р-8): незакрыто — закрытое
   * таймером или возвращённое; база — закрытые не восстановленные, идущее
   * открытое и восстановленные вне её. База пуста — доли нет.
   */
  stats(): SessionStats {
    const closed = this.sessions.filter(
      (session) =>
        session.closedBy !== undefined && session.closedBy !== 'reconstructed',
    );
    const unclosed = closed.filter(
      (session) => session.closedBy === 'timeout' || session.returned === true,
    ).length;
    return {
      count: this.sessions.length,
      unclosedPercent:
        closed.length === 0
          ? null
          : Math.round((unclosed / closed.length) * 100),
    };
  }

  /**
   * До какого момента занятие можно вернуть: только закрытое по таймеру —
   * окно от автозакрытия (`endedAt` + таймер), граница включительно.
   */
  returnableUntil(session: StudySession): Timestamp | undefined {
    if (session.closedBy !== 'timeout' || session.endedAt === undefined) {
      return undefined;
    }
    return this.returnWindowEnd(session.endedAt, session.idleMinutes);
  }

  /**
   * Можно ли вернуть занятие в момент `at`: срок известен и не истёк, граница
   * включительно. Единственное место правила срока — им пользуются
   * `returnSession` и `view`.
   */
  canReturn(session: StudySession, at: Timestamp): boolean {
    const until = this.returnableUntil(session);
    return until !== undefined && at <= until;
  }

  /**
   * Что пора сделать с открытым занятием в `at`: таймер истёк — закрыть;
   * иначе — последнее пройденное напоминание, если оно ещё не отправлено
   * (пропущенное раннее не догоняется). Не больше одного действия за прогон.
   */
  tick(at: Timestamp): SessionTick | undefined {
    const open = this.open();
    if (open === undefined) return undefined;
    if (this.expired(open, at)) {
      return {
        kind: 'timeout',
        session: this.closed(open, 'timeout', at),
        returnableUntil: this.returnWindowEnd(
          open.lastActionAt,
          open.idleMinutes,
        ),
      };
    }
    const idle = at - open.lastActionAt;
    const due = SESSION_REMINDERS_MINUTES_LEFT.findLastIndex(
      (left) => idle >= (open.idleMinutes - left) * MINUTE_MS,
    );
    const minutesLeft = SESSION_REMINDERS_MINUTES_LEFT[due];
    // Номер напоминания с 1 — отметка `remindersSent` после отправки
    const sent = due + 1;
    if (minutesLeft === undefined || (open.remindersSent ?? 0) >= sent) {
      return undefined;
    }
    return {
      kind: 'reminder',
      session: { ...open, remindersSent: sent },
      minutesLeft,
    };
  }

  /**
   * Блок `session` во view. Открытое и окно возврата — только у живой
   * записи (`inProgress`): закрытая запись показывает лишь последний итог.
   * Окно — если последнее занятие закрыто по таймеру; момент `at` отсекает
   * истёкший срок (`canReturn` — то же правило, что у `returnSession`), без
   * `at` окно отдаётся всегда — часов у `view()` нет (DOM-14).
   */
  view(inProgress: boolean, at?: Timestamp): StudySessionView {
    const view: StudySessionView = {};
    const open = this.open();
    if (inProgress && open !== undefined) {
      view.open = {
        startedAt: open.startedAt,
        lastActionAt: open.lastActionAt,
        idleMinutes: open.idleMinutes,
      };
    }
    const closed = this.lastClosed();
    if (closed !== undefined) {
      const { closedBy, session } = closed;
      const { startedAt, endedAt, durationMinutes, steps } =
        this.summary(session);
      view.last = {
        startedAt,
        endedAt,
        closedBy,
        returned: session.returned ?? false,
        durationMinutes,
        steps,
        idleMinutes: session.idleMinutes,
      };
    }
    const last = this.last();
    if (inProgress && last !== undefined) {
      const until = this.returnableUntil(last);
      if (
        until !== undefined &&
        (at === undefined || this.canReturn(last, at))
      ) {
        view.returnableUntil = until;
      }
    }
    return view;
  }

  // ── Новые значения ──

  /** Действие в занятии: последнее действие — `at`, напоминания сброшены. */
  touched(session: StudySession, at: Timestamp): StudySession {
    return { ...session, lastActionAt: at, remindersSent: 0 };
  }

  /**
   * Закрытое занятие (единственное место правила Р-4): живое в `at` —
   * причиной `closedBy` в момент `at`; истёкшее — по таймеру в последнем
   * действии, какой бы ни была причина.
   */
  closed(
    session: StudySession,
    closedBy: StudySessionClosedBy,
    at: Timestamp,
  ): StudySession {
    return this.expired(session, at)
      ? { ...session, endedAt: session.lastActionAt, closedBy: 'timeout' }
      : { ...session, endedAt: at, closedBy };
  }

  /** Возвращённое занятие: снова открыто, `returned`, таймер заново. */
  reopened(session: StudySession, at: Timestamp): StudySession {
    const { endedAt: _, closedBy: __, ...open } = session;
    return { ...this.touched(open, at), returned: true };
  }

  /** Список с заменой последнего занятия (журнал пуст — из одного занятия). */
  replacingLast(session: StudySession): StudySession[] {
    return [...this.sessions.slice(0, -1), session];
  }

  /** Список с новым занятием в конце. */
  appending(session: StudySession): StudySession[] {
    return [...this.sessions, session];
  }

  /**
   * Занятия по отметкам шагов (Р-7) для записи без занятий: разрыв больше
   * таймера — новое занятие; начало — на медиану промежутков (не больше
   * таймера) раньше первой отметки, но не раньше зачисления; промежутков
   * нет — `RECONSTRUCTED_START_MINUTES`. Запись с занятиями или без
   * собственных «Выполнено» — пусто, писать нечего.
   */
  reconstruction(): StudySession[] {
    if (this.sessions.length > 0) return [];
    const marks = this.steps
      .flatMap((step) =>
        step.completedAt === undefined || step.completionSource !== undefined
          ? []
          : [step.completedAt],
      )
      .sort((a, b) => a - b);
    const idleMs = SESSION_IDLE_MINUTES * MINUTE_MS;
    const gaps: number[] = [];
    for (let index = 1; index < marks.length; index++) {
      const previous = marks[index - 1];
      const mark = marks[index];
      if (previous === undefined || mark === undefined) continue;
      if (mark - previous <= idleMs) gaps.push(mark - previous);
    }
    const median =
      new DurationSample(gaps).median() ??
      RECONSTRUCTED_START_MINUTES * MINUTE_MS;
    const reconstructed: StudySession[] = [];
    for (const group of this.groupedByGap(marks, idleMs)) {
      const startedMark = group[0];
      const endedAt = group.at(-1);
      if (startedMark === undefined || endedAt === undefined) continue;
      reconstructed.push({
        startedAt: Math.round(
          Math.min(
            startedMark,
            Math.max(this.enrolledAt, startedMark - median),
          ),
        ),
        lastActionAt: endedAt,
        endedAt,
        closedBy: 'reconstructed',
        idleMinutes: SESSION_IDLE_MINUTES,
      });
    }
    return reconstructed;
  }

  // ── Служебное ──

  /** Отметки по занятиям: разрыв больше `idleMs` начинает новое (ровно — текущее). */
  private groupedByGap(
    marks: readonly Timestamp[],
    idleMs: number,
  ): Timestamp[][] {
    const groups: Timestamp[][] = [];
    let current: Timestamp[] = [];
    for (const mark of marks) {
      const previous = current.at(-1);
      if (previous !== undefined && mark - previous > idleMs) {
        groups.push(current);
        current = [];
      }
      current.push(mark);
    }
    if (current.length > 0) groups.push(current);
    return groups;
  }

  /** Таймер истёк в `at`: прошло не меньше `idleMinutes` от последнего действия. */
  private expired(session: StudySession, at: Timestamp): boolean {
    return at >= session.lastActionAt + session.idleMinutes * MINUTE_MS;
  }

  /** Конец окна возврата: автозакрытие (`endedAt` + таймер) + окно. */
  private returnWindowEnd(endedAt: Timestamp, idleMinutes: number): Timestamp {
    return endedAt + (idleMinutes + SESSION_RETURN_WINDOW_MINUTES) * MINUTE_MS;
  }

  /** Последнее закрытое занятие с причиной закрытия. */
  private lastClosed():
    | { session: StudySession; closedBy: StudySessionClosedBy }
    | undefined {
    const session = this.sessions.findLast((s) => s.closedBy !== undefined);
    return session?.closedBy === undefined
      ? undefined
      : { session, closedBy: session.closedBy };
  }
}
