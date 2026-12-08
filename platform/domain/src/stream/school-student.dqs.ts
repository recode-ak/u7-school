import type { ReadonlyAr } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';
import type { StudentAr } from './student/student.ar';

/**
 * DQS «студент школы» (DOM-07, API-01): единственное место, где решено, кто
 * студент школы, — у пользователя есть живая запись (зачислен или учится) в
 * потоке школы. Живых записей у человека может быть несколько. Школа записи —
 * школа её потока, поэтому вместе с записями передаются потоки. Над
 * записями пользователя; вступление и уход из группы студентов и исключение из
 * неё спрашивают это. Только читает.
 *
 * @see school-student.dqs.test.ts
 */
export class SchoolStudentDqs<R extends ReadonlyAr<StudentAr>> {
  constructor(
    private readonly records: readonly R[],
    private readonly streams: readonly ReadonlyAr<StreamAr>[],
  ) {}

  /** Живые записи в порядке входа. */
  live(): R[] {
    return this.records.filter((record) => record.isInProgress());
  }

  /**
   * Живые записи в потоках школы. Запись без своего потока среди переданных
   * пропускается, как в `PassedModulesDqs.moduleIds()`.
   */
  liveIn(schoolId: string): R[] {
    return this.live().filter((record) =>
      this.streams.some(
        (stream) =>
          record.belongsToStream(stream.uuid) &&
          stream.belongsToSchool(schoolId),
      ),
    );
  }

  /** У пользователя есть живая запись. */
  isStudent(): boolean {
    return this.live().length > 0;
  }

  /** У пользователя есть живая запись в потоке школы. */
  isStudentOf(schoolId: string): boolean {
    return this.liveIn(schoolId).length > 0;
  }
}
