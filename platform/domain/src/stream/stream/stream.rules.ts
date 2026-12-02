import { DomainRuleDef, err, ok, RulesDef } from 'dmg-core';
import { StreamErrors } from './stream.errors';
import type { StreamStudentFact } from './stream.types';

/** Контекст правила завершения: студенты потока. */
export type StudentsSettledCtx = {
  readonly students: readonly StreamStudentFact[];
};

/**
 * Поток завершается, только когда у каждого студента есть исход —
 * допуск без субъекта (D-40). «Есть ли исход» отвечает студент (`settled`
 * в факте); отказ перечисляет тех, кто ещё не определился.
 */
const studentsSettled = DomainRuleDef.define({
  name: 'studentsSettled',
  label: 'У всех студентов есть исход',
  description:
    'Поток завершается, только если ни один студент не учится и не ждёт старта: ментор указал исход каждому.',
  error: StreamErrors.STUDENTS_IN_PROGRESS,
  check: ({ students }: StudentsSettledCtx) => {
    const pending = students
      .filter((student) => !student.settled)
      .map(({ userId, status }) => ({ userId, status }));
    return pending.length === 0
      ? ok()
      : err(StreamErrors.STUDENTS_IN_PROGRESS.make({ pending }));
  },
});

/** Контекст правила старта: изменённый день школы и сегодняшний день школы. */
export type StartNotInPastCtx = {
  readonly startDay?: string;
  readonly today: string;
};

/**
 * Старт не в прошлом: сравнение по дню школы, а не по моменту — день
 * приходит из `SchoolDay`, часы и зона в контексте уже свёрнуты в `today`.
 * `startDay` нет — день не менялся: правка названия потока со старым стартом
 * не должна отказывать.
 */
const startNotInPast = DomainRuleDef.define({
  name: 'startNotInPast',
  label: 'Старт не в прошлом',
  description:
    'День старта не раньше сегодняшнего дня школы; проверяется только изменённый день.',
  error: StreamErrors.START_IN_PAST,
  check: ({ startDay, today }: StartNotInPastCtx) =>
    startDay === undefined || startDay >= today
      ? ok()
      : StreamErrors.START_IN_PAST.err(),
});

export const StreamRules = RulesDef.define({
  name: 'stream',
  label: 'Правила потоков',
  description:
    'Допустимость действий с потоком: состояние студентов и день старта.',
  rules: { studentsSettled, startNotInPast },
});
