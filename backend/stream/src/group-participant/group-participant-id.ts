import { DeterministicId } from '../deterministic-id';

/**
 * Id участника группы студентов (В1, П-1): один агрегат на пару «человек +
 * школа» — id выводится из пары (`DeterministicId`), вторая попытка создать его
 * при гонке двух первых сигналов — конфликт версии, а не дубль. Не класс: у
 * него только статический член (`noStaticOnlyClass`).
 */
export const GroupParticipantId = {
  /**
   * Id записи пары «человек + школа»: та же пара — тот же id, другая пара —
   * другой.
   */
  of(schoolId: string, userId: string): string {
    return new DeterministicId(
      `group-participant:${schoolId}:${userId}`,
    ).uuid();
  },
};
