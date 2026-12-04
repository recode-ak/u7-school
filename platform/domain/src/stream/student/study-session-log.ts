import { F, type Timestamp } from 'dmg-core';
import * as v from 'valibot';
import {
  STUDY_SESSION_CLOSERS,
  type StudentState,
  type StudySession,
  type StudySessionClosedBy,
} from './student.state';
import {
  MINUTE_MS,
  SESSION_REMINDERS_MINUTES_LEFT,
  SESSION_RETURN_WINDOW_MINUTES,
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
  ) {}

  /** Занятия и шаги записи; запись без занятий (D-36) — пустой журнал. */
  static of(
    state: Pick<StudentState, 'studySessions' | 'steps'>,
  ): StudySessionLog {
    return new StudySessionLog(state.studySessions ?? [], state.steps);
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
   * Окно — если последнее занятие закрыто по таймеру; истечение проверяет
   * `returnSession` в момент вызова.
   */
  view(inProgress: boolean): StudySessionView {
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
      };
    }
    const last = this.last();
    const until = last === undefined ? undefined : this.returnableUntil(last);
    if (inProgress && until !== undefined) view.returnableUntil = until;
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

  // ── Служебное ──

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
