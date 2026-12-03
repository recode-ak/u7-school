import type { ReadonlyAr } from 'dmg-core';
import type { StudentAr } from './student/student.ar';

/**
 * DQS «своя запись в потоке» (D-40, API-01): единственное место выбора записи
 * пользователя в потоке — самая новая по `enrolledAt`. Записи пользователя уже
 * отобраны вызывающим (`findByUser`), статус не важен: у потока бывает и
 * ушедший, и зачисленный заново. Её спрашивают выбор «что дальше» и чтение
 * для карточки, чтобы оба видели одну запись. Только читает (DOM-14).
 */
export class OwnStudentDqs<R extends ReadonlyAr<StudentAr>> {
  constructor(private readonly records: readonly R[]) {}

  /** Самая новая по `enrolledAt` запись в потоке; нет записи — `undefined`. */
  inStream(streamId: string): R | undefined {
    let newest: R | undefined;
    for (const record of this.records) {
      if (!record.belongsToStream(streamId)) continue;
      if (
        newest === undefined ||
        record.view().enrolledAt > newest.view().enrolledAt
      ) {
        newest = record;
      }
    }
    return newest;
  }
}
