import type { ReadonlyAr } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';
import type { StudentAr } from './student/student.ar';

/**
 * DQS «кого предупредить о постороннем в группе студентов» (О-1, вариант A):
 * студент школы — у пользователя есть живая запись студента (П-2); такому
 * сообщения нет. Иначе предупреждают менторов потоков, где идёт набор или
 * учёба, — по одному потоку на ментора: событие `outsiderJoinedGroup`
 * публикует поток, а получатель уведомления — ментор события. Порядок —
 * первое вхождение в `streams`.
 */
export class OutsiderWatchDqs {
  constructor(
    private readonly streams: readonly StreamAr[],
    private readonly records: readonly ReadonlyAr<StudentAr>[],
  ) {}

  /** Потоки-адресаты: по одному на ментора; студент школы или потоков нет — пусто. */
  outsiderStreams(): StreamAr[] {
    if (this.records.some((record) => record.isInProgress())) return [];
    const byMentor = new Map<string, StreamAr>();
    for (const stream of this.streams) {
      if (!stream.isInProgress()) continue;
      if (byMentor.has(stream.mentorId())) continue;
      byMentor.set(stream.mentorId(), stream);
    }
    return [...byMentor.values()];
  }
}
