import { createHash } from 'node:crypto';

/**
 * Детерминированный uuid версии 8 из sha256 строки-основания: тот же `seed` —
 * тот же id, без новой зависимости. Адрес агрегата «один на ключ»: вторая
 * попытка создать его при гонке — конфликт версии, а не дубль в файле. Хеш — в
 * прикладном слое (ARC-02): домену `node:crypto` недоступен, а id хранится в
 * данных — алгоритм менять нельзя (закреплён в `deterministic-id.test.ts`).
 */
export class DeterministicId {
  constructor(private readonly seed: string) {}

  /** uuid из `seed`: биты версии (8) и варианта RFC 4122 требует схема `F.uuid`. */
  uuid(): string {
    const digest = createHash('sha256').update(this.seed).digest();
    digest.writeUInt8((digest.readUInt8(6) & 0x0f) | 0x80, 6);
    digest.writeUInt8((digest.readUInt8(8) & 0x3f) | 0x80, 8);
    const hex = digest.toString('hex').slice(0, 32);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  }
}
