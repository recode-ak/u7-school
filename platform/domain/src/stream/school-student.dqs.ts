import type { ReadonlyAr } from 'dmg-core';
import type { StudentAr } from './student/student.ar';

/**
 * DQS «студент школы» (D-40, API-01): единственное место, где решено, кто
 * студент школы, — у пользователя есть живая запись (зачислен или учится) в
 * любом потоке. Живая запись у пользователя не больше одной
 * (`notStudyingElsewhere`). Над записями пользователя; вступление и уход из
 * группы студентов, исключение из неё и правило зачисления спрашивают это.
 */
export class SchoolStudentDqs<R extends ReadonlyAr<StudentAr>> {
  constructor(private readonly records: readonly R[]) {}

  /** Живая запись пользователя; нет — он не студент школы. */
  liveRecord(): R | undefined {
    return this.records.find((record) => record.isInProgress());
  }

  /** Пользователь — студент школы. */
  isStudent(): boolean {
    return this.liveRecord() !== undefined;
  }
}
