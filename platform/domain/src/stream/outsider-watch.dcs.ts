import { ok, type ReadonlyAr, type Result, type Timestamp } from 'dmg-core';
import { SchoolStudentDqs } from './school-student.dqs';
import type { StreamAr } from './stream/stream.ar';
import type { StudentAr } from './student/student.ar';

/**
 * DCS «предупредить о постороннем в группе студентов» (DOM-06): студенту
 * школы сообщения нет; иначе событие `outsiderJoinedGroup` публикуют потоки
 * набора и учёбы — по одному на ментора, получатель уведомления — ментор
 * события. Порядок — первое вхождение в `streams`. Место события на потоке
 * временное — до модуля школы.
 */
export class OutsiderWatchDcs {
  constructor(
    private readonly streams: readonly StreamAr[],
    private readonly records: readonly ReadonlyAr<StudentAr>[],
  ) {}

  /** Меняет потоки-адресаты и отдаёт их вызывающему на регистрацию; пусто — тишина. */
  noteOutsiders(
    userId: string | undefined,
    at: Timestamp,
  ): Result<StreamAr[], never> {
    if (new SchoolStudentDqs(this.records).isStudent()) return ok([]);
    const byMentor = new Map<string, StreamAr>();
    for (const stream of this.streams) {
      if (!stream.isInProgress()) continue;
      if (byMentor.has(stream.mentorId())) continue;
      byMentor.set(stream.mentorId(), stream);
    }
    const noted = [...byMentor.values()];
    for (const stream of noted) {
      const result = stream.noteOutsider(userId, at);
      if (!result.ok) return result;
    }
    return ok(noted);
  }
}
