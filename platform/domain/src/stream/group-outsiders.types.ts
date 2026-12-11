import { F, type ReadonlyAr, type Timestamp } from 'dmg-core';
import type * as v from 'valibot';
import type { GroupParticipantAr } from './group-participant/group-participant.ar';
import type { StudentAr } from './student/student.ar';
import type { GroupPersonFacts } from './student-group.types';

/**
 * Кандидат в посторонние: участник группы, записи студента этого человека и
 * факты школы, которых в записях нет.
 */
export type GroupOutsiderCandidate = {
  readonly participant: ReadonlyAr<GroupParticipantAr>;
  readonly records: readonly ReadonlyAr<StudentAr>[];
  readonly facts: GroupPersonFacts;
};

/** Посторонний в группе студентов — элемент списка «участники без основания». */
export type GroupOutsider = {
  readonly participantId: string;
  readonly userId: string;
  readonly since: Timestamp;
};

/**
 * Решение по участнику без основания: ждёт решения (`listed`), исключён
 * (`excluded`), оставлен (`kept`) или уже не ждёт — вышел из группы или у
 * него появилось основание (`gone`).
 */
export const GroupOutsiderStatusVo = F.picklist(
  ['listed', 'excluded', 'kept', 'gone'],
  'решения по участнику без основания',
);
export type GroupOutsiderStatus = v.InferOutput<typeof GroupOutsiderStatusVo>;
