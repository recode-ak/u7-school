import { createHash } from 'node:crypto';

/**
 * Id участника группы студентов (В1, П-1): один агрегат на пару «человек +
 * школа», вторая попытка создать его при гонке двух первых сигналов — конфликт
 * версии, а не дубль в файле. UUID версии 8 из sha256 пары: детерминированный
 * адрес без новой зависимости. Хеш — в прикладном слое (ARC-02): домену
 * `node:crypto` недоступен, а id хранится в данных — алгоритм менять нельзя. Не
 * класс: у него только статический член (`noStaticOnlyClass`).
 */
export const GroupParticipantId = {
  /**
   * Id записи пары «человек + школа»: та же пара — тот же id, другая пара —
   * другой.
   */
  of(schoolId: string, userId: string): string {
    const digest = createHash('sha256')
      .update(`group-participant:${schoolId}:${userId}`)
      .digest();
    // Биты версии (8) и варианта RFC 4122 — их требует схема `F.uuid`
    digest.writeUInt8((digest.readUInt8(6) & 0x0f) | 0x80, 6);
    digest.writeUInt8((digest.readUInt8(8) & 0x3f) | 0x80, 8);
    const hex = digest.toString('hex').slice(0, 32);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  },
};
