import { createHash } from 'node:crypto';
import type { EnrollmentAttemptPair } from '@u7-scl/domain/stream';

/**
 * Id записи попыток пары «человек + поток» (П-3): одна пара — одна запись,
 * вторая попытка создать ту же — конфликт версии вместо дубля в файле.
 * UUID версии 8 из sha256 пары: детерминированный адрес без новой
 * зависимости. Хеш — здесь, а не в домене: ARC-02 запрещает домену и kernel
 * импорт `node:crypto`, а id хранится в данных — алгоритм менять нельзя.
 * Не класс: у него только статический член (`noStaticOnlyClass`).
 */
export const EnrollmentAttemptId = {
  /** Id пары: та же пара — тот же id, другой человек или поток — другой. */
  of({ userId, streamId }: EnrollmentAttemptPair): string {
    const digest = createHash('sha256')
      .update(`enrollment-attempt:${userId}:${streamId}`)
      .digest();
    // Биты версии (8) и варианта RFC 4122 — их требует схема `F.uuid`
    digest.writeUInt8((digest.readUInt8(6) & 0x0f) | 0x80, 6);
    digest.writeUInt8((digest.readUInt8(8) & 0x3f) | 0x80, 8);
    const hex = digest.toString('hex').slice(0, 32);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  },
};
